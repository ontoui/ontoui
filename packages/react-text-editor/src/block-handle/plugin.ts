import { DOMSerializer } from 'prosemirror-model';
import { NodeSelection, Plugin, PluginKey, Selection, type PluginView } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';

import { deleteBlock, duplicateBlock, selectBlock } from './commands.js';

export const blockHandleKey = new PluginKey('blockHandle');

/** Mirrors the table grip menu (`table/overlay.tsx`) so the two read the same. */
const MENU_CSS =
  'position:fixed;min-width:160px;padding:4px;background:#fff;' +
  'border:1px solid #e2e2e4;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,0.14);' +
  'z-index:30;display:flex;flex-direction:column;gap:1px;';
const MENU_ITEM_CSS =
  'display:flex;align-items:center;gap:8px;' +
  'appearance:none;border:none;background:transparent;text-align:left;' +
  'font:inherit;font-size:0.875rem;padding:6px 8px;border-radius:5px;cursor:pointer;';
/**
 * Transparent backdrop over the whole editor, shown while the menu is open. It
 * sits above the content (and the grip) but below the menu, so the first click
 * lands here and only dismisses the menu — see {@link BlockHandleView.openMenu}.
 */
const BACKDROP_CSS = 'position:absolute;inset:0;z-index:2;cursor:default;';

/** Grip width, in px; the gutter must leave at least this much room. */
const HANDLE_WIDTH = 22;
/** Grip height, in px. */
const HANDLE_HEIGHT = 28;
/** Gap between the grip's right edge and the block's left edge, in px. */
const GAP = 8;

/**
 * lucide-react's `GripVertical`, inlined as an SVG string. The handle lives
 * outside the editable DOM and is driven by raw events (native drag-and-drop),
 * so it's plain DOM with inline styles — the same "no CSS to import" approach
 * the table controls take — rather than a React node view.
 */
const GRIP_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/></svg>`;

/**
 * Menu-item glyphs, inlined as SVG strings like {@link GRIP_SVG} (this menu is
 * plain DOM, not React). Duplicate uses lucide's `Copy`, Delete uses `Trash2`,
 * matching the table grip menu (`table/overlay.tsx`).
 */
const ICON_SVG_ATTRS =
  'xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" ' +
  'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const DUPLICATE_SVG =
  `<svg ${ICON_SVG_ATTRS}><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>` +
  `<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`;
const DELETE_SVG =
  `<svg ${ICON_SVG_ATTRS}><path d="M10 11v6"/><path d="M14 11v6"/>` +
  `<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/>` +
  `<path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;

/** The top-level block currently under the grip. */
interface Tracked {
  /** Document position *before* the block (a direct child of the doc). */
  pos: number;
  /** The block's outer DOM node, used for measuring and the drag image. */
  dom: HTMLElement;
}

/**
 * Draws a drag grip in the left gutter that follows the block
 * under the pointer. Click it to select the whole block; drag it to reorder
 * blocks (paired with `dropCursor` for the drop indicator — see `editor.tsx`).
 */
class BlockHandleView implements PluginView {
  private readonly handle: HTMLElement;
  private readonly parent: HTMLElement;
  private tracked: Tracked | null = null;
  /** The open context menu (Duplicate / Delete), or `null` when closed. */
  private menu: HTMLElement | null = null;
  /** The backdrop shown over the editor while the menu is open, or `null`. */
  private backdrop: HTMLElement | null = null;

  constructor(private readonly view: EditorView) {
    // The grip is a sibling of the editable surface, positioned within its
    // host. Promote the host to a positioned ancestor if it isn't already.
    this.parent = view.dom.parentElement ?? document.body;
    if (getComputedStyle(this.parent).position === 'static') {
      this.parent.style.position = 'relative';
    }

    this.handle = document.createElement('div');
    this.handle.className = 'pm-block-handle';
    this.handle.setAttribute('draggable', 'true');
    this.handle.setAttribute('contenteditable', 'false');
    this.handle.setAttribute('aria-label', 'Drag to move; click for actions');
    this.handle.style.cssText =
      `position:absolute;top:0;left:0;width:${HANDLE_WIDTH}px;height:${HANDLE_HEIGHT}px;` +
      'display:flex;align-items:center;justify-content:center;border-radius:6px;' +
      'color:#9b9a97;cursor:grab;opacity:0;pointer-events:none;' +
      'transition:opacity 80ms ease;user-select:none;z-index:1;';
    this.handle.innerHTML = GRIP_SVG;
    this.parent.appendChild(this.handle);

    this.handle.addEventListener('mouseenter', this.onHandleEnter);
    this.handle.addEventListener('mouseleave', this.onHandleLeave);
    this.handle.addEventListener('click', this.onClick);
    this.handle.addEventListener('dragstart', this.onDragStart);
    this.handle.addEventListener('dragend', this.onDragEnd);
    view.dom.addEventListener('mousemove', this.onMouseMove);
    this.parent.addEventListener('mouseleave', this.onParentLeave);
  }

  /** Keep the grip aligned as the document/layout changes under it. */
  update(): void {
    if (this.tracked && this.tracked.dom.isConnected) {
      this.position(this.tracked.dom);
    } else {
      this.hide();
    }
  }

  destroy(): void {
    this.closeMenu();
    this.handle.removeEventListener('mouseenter', this.onHandleEnter);
    this.handle.removeEventListener('mouseleave', this.onHandleLeave);
    this.handle.removeEventListener('click', this.onClick);
    this.handle.removeEventListener('dragstart', this.onDragStart);
    this.handle.removeEventListener('dragend', this.onDragEnd);
    this.view.dom.removeEventListener('mousemove', this.onMouseMove);
    this.parent.removeEventListener('mouseleave', this.onParentLeave);
    this.handle.remove();
  }

  /** Climb from an event target to the doc child it belongs to, with its pos. */
  private blockFromTarget(target: EventTarget | null): Tracked | null {
    let el = target as HTMLElement | null;
    while (el && el.parentElement !== this.view.dom) el = el.parentElement;
    if (!el || el.parentElement !== this.view.dom) return null;

    let found: Tracked | null = null;
    this.view.state.doc.forEach((_node, offset) => {
      if (found) return;
      if (this.view.nodeDOM(offset) === el) found = { pos: offset, dom: el! };
    });
    return found;
  }

  /**
   * The doc child nearest the pointer's vertical position. Used when the
   * pointer is over the left gutter — the editor's padding, where the event
   * target is the editable surface itself, not any block — so entering from the
   * left reveals the grip immediately instead of only once a block is reached.
   */
  private blockAtY(clientY: number): Tracked | null {
    let found: Tracked | null = null;
    let bestGap = Infinity;
    this.view.state.doc.forEach((_node, offset) => {
      const dom = this.view.nodeDOM(offset);
      if (!(dom instanceof HTMLElement)) return;
      const rect = dom.getBoundingClientRect();
      const gap =
        clientY < rect.top ? rect.top - clientY : clientY > rect.bottom ? clientY - rect.bottom : 0;
      if (gap < bestGap) {
        bestGap = gap;
        found = { pos: offset, dom };
      }
    });
    return found;
  }

  private onMouseMove = (event: MouseEvent): void => {
    // Freeze the grip on its block while the action menu is open.
    if (this.menu) return;
    if (!this.view.editable) {
      this.hide();
      return;
    }
    // Over a block, target it directly; over the gutter padding (the target is
    // the editable surface itself), fall back to the block at the pointer's
    // height so the grip appears whichever side the pointer enters from.
    const block = this.blockFromTarget(event.target) ?? this.blockAtY(event.clientY);
    if (!block) return;
    this.tracked = block;
    this.handle.style.opacity = '1';
    this.handle.style.pointerEvents = 'auto';
    this.position(block.dom);
  };

  /** Hide only when the pointer leaves the whole editor, not on block gaps. */
  private onParentLeave = (): void => {
    if (!this.menu) this.hide();
  };

  private onHandleEnter = (): void => {
    this.handle.style.background = '#efefef';
  };

  private onHandleLeave = (): void => {
    this.handle.style.background = 'transparent';
  };

  // Clicking the grip selects the block and opens its action menu (the grip
  // gesture). Drags are handled by `onDragStart`, which fires instead.
  private onClick = (): void => {
    if (!this.tracked) return;
    const { pos } = this.tracked;
    selectBlock(this.view, pos);
    this.openMenu(pos);
  };

  /** Open the Duplicate / Delete menu next to the grip, acting on `pos`. */
  private openMenu(pos: number): void {
    this.closeMenu();

    // A transparent backdrop over the whole editor. While the menu is open the
    // first click lands here, not on the content, so it only dismisses the menu
    // — ProseMirror never sees it, so the block stays selected (its halo
    // persists). A second click, after the backdrop is gone, deselects as usual.
    // `preventDefault` keeps focus (and the visible selection) in the editor.
    const backdrop = document.createElement('div');
    backdrop.className = 'pm-block-menu-backdrop';
    backdrop.setAttribute('contenteditable', 'false');
    backdrop.style.cssText = BACKDROP_CSS;
    backdrop.addEventListener('mousedown', (event) => {
      event.preventDefault();
      this.closeMenu();
    });
    this.parent.appendChild(backdrop);
    this.backdrop = backdrop;

    const rect = this.handle.getBoundingClientRect();
    const menu = document.createElement('div');
    menu.className = 'pm-block-menu';
    menu.setAttribute('contenteditable', 'false');
    menu.style.cssText = MENU_CSS;
    menu.style.left = `${rect.left}px`;
    menu.style.top = `${rect.bottom + 4}px`;
    menu.appendChild(
      this.menuItem('Duplicate', DUPLICATE_SVG, () => duplicateBlock(this.view, pos)),
    );
    menu.appendChild(this.menuItem('Delete', DELETE_SVG, () => deleteBlock(this.view, pos), true));
    document.body.appendChild(menu);
    this.menu = menu;

    document.addEventListener('keydown', this.onMenuKeyDown, true);
    window.addEventListener('scroll', this.onMenuDismiss, true);
    window.addEventListener('resize', this.onMenuDismiss);
  }

  private closeMenu(): void {
    if (!this.menu) return;
    this.menu.remove();
    this.menu = null;
    this.backdrop?.remove();
    this.backdrop = null;
    document.removeEventListener('keydown', this.onMenuKeyDown, true);
    window.removeEventListener('scroll', this.onMenuDismiss, true);
    window.removeEventListener('resize', this.onMenuDismiss);
  }

  private menuItem(
    label: string,
    icon: string,
    run: () => void,
    danger = false,
  ): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    // The icon is aria-hidden so the button's accessible name stays the label.
    button.innerHTML =
      `<span aria-hidden="true" style="display:flex;flex-shrink:0;opacity:0.75">${icon}</span>` +
      `<span>${label}</span>`;
    button.style.cssText = MENU_ITEM_CSS + `color:${danger ? '#c0392b' : '#222'};`;
    // Pointerdown (not click) so the action fires before focus/selection moves,
    // matching the table menu.
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      run();
      this.closeMenu();
    });
    button.addEventListener('mouseenter', () => {
      button.style.background = '#f1f1f3';
    });
    button.addEventListener('mouseleave', () => {
      button.style.background = 'transparent';
    });
    return button;
  }

  private onMenuKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    // Mirror the backdrop's click staging for the keyboard: this first Escape
    // only closes the menu and refocuses the editor, leaving the block selected.
    // Swallow it so it doesn't also reach ProseMirror's Escape handler (the
    // plugin's `handleKeyDown` below), which deselects — that's what a *second*
    // Escape is for.
    event.preventDefault();
    event.stopImmediatePropagation();
    this.closeMenu();
    this.view.focus();
  };

  private onMenuDismiss = (): void => this.closeMenu();

  private onDragStart = (event: DragEvent): void => {
    if (!this.tracked || !event.dataTransfer) return;
    const { pos, dom } = this.tracked;
    const node = this.view.state.doc.nodeAt(pos);
    if (!node) return;

    // Select the block, then arm `view.dragging` the way ProseMirror does for
    // its own node drags: pass the `NodeSelection` as `node` so the drop
    // handler deletes exactly this block (and keeps it mapped if the document
    // shifts mid-drag), rather than relying on the live selection. `node` isn't
    // in the public type, so widen it.
    const selection = NodeSelection.create(this.view.state.doc, pos);
    this.view.dispatch(this.view.state.tr.setSelection(selection));
    this.view.dragging = {
      slice: selection.content(),
      move: true,
      node: selection,
    } as EditorView['dragging'];

    const rendered = DOMSerializer.fromSchema(this.view.state.schema).serializeNode(node);
    const wrap = document.createElement('div');
    wrap.appendChild(rendered);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.clearData();
    event.dataTransfer.setData('text/html', wrap.innerHTML);
    event.dataTransfer.setData('text/plain', node.textContent);
    event.dataTransfer.setDragImage(dom, 0, 0);
    this.handle.style.cursor = 'grabbing';
  };

  private onDragEnd = (): void => {
    // ProseMirror clears `dragging` on a successful drop; clear it for a
    // cancelled drag (dropped outside the editor) too.
    this.view.dragging = null;
    this.handle.style.cursor = 'grab';
  };

  /** Place the grip just left of the block, centered on its first line. */
  private position(dom: HTMLElement): void {
    const parentBox = this.parent.getBoundingClientRect();
    const box = dom.getBoundingClientRect();
    const style = getComputedStyle(dom);
    let lineHeight = parseFloat(style.lineHeight);
    if (Number.isNaN(lineHeight)) {
      lineHeight = parseFloat(style.fontSize) * 1.2 || HANDLE_HEIGHT;
    }
    const padTop = parseFloat(style.paddingTop) || 0;
    this.handle.style.top = `${box.top - parentBox.top + padTop + (lineHeight - HANDLE_HEIGHT) / 2}px`;
    this.handle.style.left = `${box.left - parentBox.left - HANDLE_WIDTH - GAP}px`;
  }

  private hide(): void {
    this.handle.style.opacity = '0';
    this.handle.style.pointerEvents = 'none';
    this.tracked = null;
  }
}

/**
 * Registers the left-gutter block handle. Reserve gutter room with left padding
 * on the editor (the grip is ~26px wide); without it the grip overflows to the
 * left of the editor box. Pair with `dropCursor()` for the drop indicator.
 */
export function blockHandlePlugin(): Plugin {
  return new Plugin({
    key: blockHandleKey,
    view: (editorView) => new BlockHandleView(editorView),
    props: {
      // Escape deselects a node-selected block (clearing its halo), dropping the
      // caret at the block's start. When the action menu is open, its own
      // Escape handler runs first and swallows the key, so this fires only on a
      // *second* Escape — staging the same way the outside-click dismissal does.
      handleKeyDown(view, event) {
        if (event.key !== 'Escape') return false;
        const { selection } = view.state;
        if (!(selection instanceof NodeSelection)) return false;
        const $start = view.state.doc.resolve(selection.from);
        view.dispatch(view.state.tr.setSelection(Selection.near($start, 1)));
        return true;
      },
    },
  });
}
