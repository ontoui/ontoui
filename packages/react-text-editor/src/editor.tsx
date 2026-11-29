// The stylesheets of the ProseMirror plugins the editor is built on. They ship with the
// component rather than being left to the consumer: without them the editable element, image
// resizing and table layout are all broken, so they are not optional the way a theme would be.
// They come first so `editor.css` — written to override them — wins on equal specificity.
import 'prosemirror-view/style/prosemirror.css';
import 'prosemirror-image-plugin/dist/styles/common.css';
import 'prosemirror-image-plugin/dist/styles/withResize.css';
// Layered on top of withResize: two side handles instead of all eight corners and edges, so
// images resize proportionally.
import 'prosemirror-image-plugin/dist/styles/sideResize.css';
// Table fixed layout and the cell-selection overlay. Cell borders and padding are ours, in
// editor.css.
import 'prosemirror-tables/style/tables.css';

import './editor.css';

import { baseKeymap } from 'prosemirror-commands';
import { dropCursor } from 'prosemirror-dropcursor';
import { history, redo, undo } from 'prosemirror-history';
import { imagePlugin } from 'prosemirror-image-plugin';
import { keymap } from 'prosemirror-keymap';
import { DOMParser, DOMSerializer, type Node as ProseNode } from 'prosemirror-model';
import { EditorState, NodeSelection, type Plugin } from 'prosemirror-state';
import { CellSelection } from 'prosemirror-tables';
import { EditorView } from 'prosemirror-view';
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { schema } from './schema.js';
import {
  activeColor,
  activeLink,
  applyColor,
  applyLink,
  BACKGROUND_COLOR_MARK,
  isMarkActive,
  linkRangeAt,
  marksKeymap,
  TEXT_COLOR_MARK,
  TOOLBAR_ITEMS,
  toggleToolbarMark,
} from './floating-toolbar/items.js';
import { FloatingToolbar } from './floating-toolbar/toolbar.js';
import { LinkPopup } from './floating-toolbar/link-popup.js';
import { LinkTooltip } from './floating-toolbar/link-tooltip.js';
import {
  attachFile,
  closeFilePopup,
  filePlaceholderKey,
  filePlaceholderPlugin,
} from './file/plugin.js';
import { FilePopup } from './file/popup.js';
import {
  closeImagePopup,
  embedImage,
  imagePlaceholderKey,
  imagePlaceholderPlugin,
} from './image/plugin.js';
import { ImagePopup } from './image/popup.js';
import { imageSettings } from './image/spec.js';
import {
  closeVideoPopup,
  embedVideo,
  videoPlaceholderKey,
  videoPlaceholderPlugin,
} from './video/plugin.js';
import { VideoPopup } from './video/popup.js';
import {
  closeYouTubePopup,
  embedYouTube,
  youtubePlaceholderKey,
  youtubePlaceholderPlugin,
} from './youtube/plugin.js';
import { YouTubePopup } from './youtube/popup.js';
import {
  closeVimeoPopup,
  embedVimeo,
  vimeoPlaceholderKey,
  vimeoPlaceholderPlugin,
} from './vimeo/plugin.js';
import { VimeoPopup } from './vimeo/popup.js';
import {
  closeLoomPopup,
  embedLoom,
  loomPlaceholderKey,
  loomPlaceholderPlugin,
} from './loom/plugin.js';
import { LoomPopup } from './loom/popup.js';
import { closeDatePopup, dateKey, datePlugin, setDateValue } from './date/plugin.js';
import { DatePopup } from './date/popup.js';
import { closeEmojiPicker, emojiKey, emojiPlugin, insertEmoji } from './emoji/plugin.js';
import { EmojiPopup } from './emoji/popup.js';
import { blockHandlePlugin } from './block-handle/plugin.js';
import { selectionHaloPlugin } from './selection-halo/plugin.js';
import { listKeymap } from './lists.js';
import { placeholderPlugin } from './placeholder.js';
import { tableKeymap } from './table/commands.js';
import { tablePlugins } from './table/plugin.js';
import { TABLE_NORMALIZE_META } from './table/spec.js';
import { filterSlashItems } from './slash-menu/items.js';
import { SlashMenu } from './slash-menu/menu.js';
import { selectSlashItem, slashMenuKey, slashMenuPlugin } from './slash-menu/plugin.js';

/** What React needs to render the slash menu for the current view state. */
interface MenuRender {
  query: string;
  index: number;
  /** The caret line the menu anchors to (viewport coords). */
  left: number;
  top: number;
  bottom: number;
}

/** What React needs to render the floating toolbar for the current selection. */
interface ToolbarRender {
  left: number;
  top: number;
  /** Active state keyed by toolbar item name. */
  active: Record<string, boolean>;
  /** The selection's current foreground color, or `null`. */
  textColor: string | null;
  /** The selection's current background highlight, or `null`. */
  backgroundColor: string | null;
  /** The selection's current link URL, or `null`. */
  linkHref: string | null;
}

/** Position and current value for the open link popup. */
interface LinkPopupRender {
  left: number;
  top: number;
  /** The selection range the link applies to, captured when the popup opened. */
  from: number;
  to: number;
  /** The link already on the range, or `null` for a new link. */
  href: string | null;
}

/** Position and target of the hover tooltip over a link. */
interface LinkTooltipRender {
  left: number;
  top: number;
  href: string;
  /** The hovered link's range, so **Edit** can target it. */
  from: number;
  to: number;
}

/** Anchor rect (viewport coords) the image-embed popup positions against. */
interface ImagePopupRender {
  left: number;
  top: number;
  bottom: number;
}

/** Anchor rect (viewport coords) the video-embed popup positions against. */
interface VideoPopupRender {
  left: number;
  top: number;
  bottom: number;
}

/** Anchor rect (viewport coords) the YouTube-embed popup positions against. */
interface YouTubePopupRender {
  left: number;
  top: number;
  bottom: number;
}

/** Anchor rect (viewport coords) the Vimeo-embed popup positions against. */
interface VimeoPopupRender {
  left: number;
  top: number;
  bottom: number;
}

/** Anchor rect (viewport coords) the Loom-embed popup positions against. */
interface LoomPopupRender {
  left: number;
  top: number;
  bottom: number;
}

/** Anchor rect (viewport coords) the file-attach popup positions against. */
interface FilePopupRender {
  left: number;
  top: number;
  bottom: number;
}

/** Position and current value for the open date-picker popup. */
interface DatePopupRender {
  left: number;
  top: number;
  /** The open chip's value, as `YYYY-MM-DD`. */
  value: string;
}

/** Viewport coordinates for the open emoji-picker popup's top-left corner. */
interface EmojiPopupRender {
  left: number;
  top: number;
}

export interface EditorProps {
  /**
   * Initial document, as an HTML string. The editor is uncontrolled — later
   * changes to this prop are ignored once mounted.
   */
  defaultContent?: string;
  /**
   * Whether the document is editable.
   *
   * @default true
   */
  editable?: boolean;
  /** Extra ProseMirror plugins to load alongside the defaults. */
  plugins?: Plugin[];
  /**
   * Show the `/` command menu (headings, lists, quote, divider, media embeds,
   * tables, column layouts, date and emoji).
   *
   * @default true
   */
  slashMenu?: boolean;
  /**
   * Show the floating formatting toolbar on selection.
   *
   * @default true
   */
  floatingToolbar?: boolean;
  /**
   * Show the drag handle in the left gutter (click a block to
   * select it, drag to reorder). Reserve gutter room with left padding on the
   * editor so the grip isn't clipped.
   *
   * @default true
   */
  blockHandle?: boolean;
  /**
   * Hint shown in the empty paragraph that holds the caret. Pass an empty
   * string to hide it.
   *
   * @default "Press '/' for commands"
   */
  placeholder?: string;
  /** Class applied to the element that hosts the editor. */
  className?: string;
  /** Called with the serialized HTML whenever the document changes. */
  onChange?: (html: string) => void;
}

/** Imperative handle exposed via `ref` on {@link Editor}. */
export interface EditorHandle {
  /** The underlying ProseMirror view, or `null` before mount / after unmount. */
  readonly view: EditorView | null;
  /** Serialize the current document to an HTML string. */
  getHTML(): string;
  /** Move focus into the editor. */
  focus(): void;
  /** Undo the last change. Returns `true` if anything was undone. */
  undo(): boolean;
  /** Redo the last undone change. Returns `true` if anything was redone. */
  redo(): boolean;
}

/**
 * The editor component. Owns a ProseMirror {@link EditorView} mounted into a
 * host `<div>` that React never renders into.
 *
 * This is a scaffold — the extension/command system that turns this into a
 * full editor framework is not built out yet.
 */
export const Editor = forwardRef<EditorHandle, EditorProps>(function Editor(props, ref) {
  const mountRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const focusedRef = useRef(false);
  // True while a pointer drag-selection is in progress; the toolbar stays
  // hidden until the button is released and the selection is final.
  const selectingRef = useRef(false);
  const [menu, setMenu] = useState<MenuRender | null>(null);
  const [toolbar, setToolbar] = useState<ToolbarRender | null>(null);
  const [linkPopup, setLinkPopup] = useState<LinkPopupRender | null>(null);
  const [linkTooltip, setLinkTooltip] = useState<LinkTooltipRender | null>(null);
  // Pending dismissal of the link tooltip, so moving link → tooltip keeps it up.
  const tooltipHideRef = useRef<number | undefined>(undefined);
  // True while the link popup is open. The popup's URL field holds focus, so the
  // editor is blurred; this keeps the toolbar pinned open alongside it.
  const linkPopupOpenRef = useRef(false);
  const [imagePopup, setImagePopup] = useState<ImagePopupRender | null>(null);
  const [videoPopup, setVideoPopup] = useState<VideoPopupRender | null>(null);
  const [youtubePopup, setYouTubePopup] = useState<YouTubePopupRender | null>(null);
  const [vimeoPopup, setVimeoPopup] = useState<VimeoPopupRender | null>(null);
  const [loomPopup, setLoomPopup] = useState<LoomPopupRender | null>(null);
  const [filePopup, setFilePopup] = useState<FilePopupRender | null>(null);
  const [datePopup, setDatePopup] = useState<DatePopupRender | null>(null);
  const [emojiPopup, setEmojiPopup] = useState<EmojiPopupRender | null>(null);

  // Keep the latest props reachable from the view's stable callbacks below,
  // so we can create the view exactly once without stale closures.
  const propsRef = useRef(props);
  propsRef.current = props;

  useLayoutEffect(() => {
    const { defaultContent, plugins, slashMenu, blockHandle } = propsRef.current;
    const placeholder = propsRef.current.placeholder ?? "Press '/' for commands";

    const refreshToolbar = (view: EditorView) => {
      // Hold the toolbar frozen in place while the link popup is open, so the
      // two show at once. Recomputing now would be wrong anyway — focus (and the
      // DOM selection) has moved to the popup's URL field.
      if (linkPopupOpenRef.current) return;
      const show =
        isToolbarEnabled(propsRef.current) && focusedRef.current && !selectingRef.current;
      syncFloatingToolbar(view, show, setToolbar);
    };

    const view = new EditorView(mountRef.current, {
      state: EditorState.create({
        schema,
        doc: defaultContent ? parseHTML(defaultContent) : undefined,
        plugins: [
          // The slash menu must come first so it can intercept Enter / arrows
          // while open, before `baseKeymap` turns Enter into a line break.
          ...((slashMenu ?? true) ? [slashMenuPlugin()] : []),
          ...(placeholder ? [placeholderPlugin(placeholder)] : []),
          // Image node view (resize/align/paste-drop) plus the
          // "Add image" placeholder + embed-popup state.
          imagePlugin(imageSettings),
          imagePlaceholderPlugin(),
          // The "Add video" placeholder + embed-popup state. No
          // prosemirror-image-plugin equivalent: a video is just a `<video>`
          // node, and it's kept separate from images so the two can diverge.
          videoPlaceholderPlugin(),
          // The "Add YouTube video" placeholder + embed-popup
          // state. Separate from `video` because YouTube can only be embedded
          // through its iframe player, not a plain `<video>` node.
          youtubePlaceholderPlugin(),
          // The same embed flow for Vimeo and Loom, built from the shared
          // `embed` core.
          vimeoPlaceholderPlugin(),
          loomPlaceholderPlugin(),
          // The "Add file" placeholder + attach-popup state. No
          // prosemirror-image-plugin equivalent: a file is just a link node.
          filePlaceholderPlugin(),
          // The inline `date` chip + its date-picker popup state.
          datePlugin(),
          // The emoji-picker popup state. Picking an emoji inserts its native
          // character inline as plain text, so there's no schema node for it.
          emojiPlugin(),
          // Tables: column resize, cell selection, and the hover
          // controls node view (prosemirror-tables under the hood).
          ...tablePlugins(),
          // Block handle: a drag grip in the left gutter that
          // selects a block on click and reorders blocks on drag. `dropCursor`
          // draws where the dragged block will land.
          ...((blockHandle ?? true)
            ? [dropCursor({ color: 'rgba(95, 173, 255, 0.4)', width: 4 }), blockHandlePlugin()]
            : []),
          // The selection halo over a whole-block (NodeSelection).
          // A node decoration + CSS, so it scrolls with the content (no lag).
          selectionHaloPlugin(),
          history(),
          keymap({ 'Mod-z': undo, 'Mod-y': redo, 'Mod-Shift-z': redo }),
          keymap(marksKeymap()),
          // `Tab` hops between table cells when inside one; `goToNextCell`
          // returns false elsewhere, so it falls through to the list handler.
          keymap(tableKeymap()),
          // List Enter/Shift-Enter handling must precede `baseKeymap`, which
          // otherwise turns Enter into a plain block split inside list items.
          keymap(listKeymap()),
          keymap(baseKeymap),
          ...(plugins ?? []),
        ],
      }),
      editable: () => propsRef.current.editable ?? true,
      dispatchTransaction(tr) {
        const next = view.state.apply(tr);
        view.updateState(next);
        // Skip the one-time table colwidth normalization: it's an internal
        // display fixup, not a user edit, so it shouldn't surface as a change.
        if (tr.docChanged && !tr.getMeta(TABLE_NORMALIZE_META)) {
          propsRef.current.onChange?.(serializeHTML(next.doc));
        }
        syncSlashMenu(view, setMenu);
        // Close instantly; defer opening until the just-inserted block is laid out.
        closeVanishedEmbedPopups();
        scheduleEmbedPopupSync();
        syncDatePopup(view, setDatePopup);
        syncEmojiPopup(view, setEmojiPopup);
        refreshToolbar(view);
      },
      handleDOMEvents: {
        focus() {
          focusedRef.current = true;
          refreshToolbar(view);
          return false;
        },
        blur() {
          focusedRef.current = false;
          refreshToolbar(view);
          return false;
        },
        // A mousedown inside the content starts a drag-selection: hide the
        // toolbar now and keep it hidden until the matching mouseup (below).
        mousedown() {
          selectingRef.current = true;
          refreshToolbar(view);
          return false;
        },
        // Open links in a new tab on click. A contenteditable host swallows the
        // browser's own navigation, so do it ourselves. This fires only on a
        // plain click, so drag-selecting link text (to edit it) is unaffected.
        click(_view, event) {
          const anchor = (event.target as HTMLElement | null)?.closest?.('a[href]');
          if (!anchor) return false;
          const href = anchor.getAttribute('href');
          if (href) window.open(href, '_blank', 'noopener,noreferrer');
          return true;
        },
        // Show the hover card over a link. Skipped mid-drag and when read-only:
        // the card's only action is Edit. The matching `mouseout` schedules a
        // dismissal that the card cancels if the pointer lands on it.
        mouseover(_view, event) {
          if (selectingRef.current || !view.editable) return false;
          const anchor = (event.target as HTMLElement | null)?.closest?.('a[href]');
          if (!anchor) return false;
          window.clearTimeout(tooltipHideRef.current);
          showLinkTooltip(view, anchor, setLinkTooltip);
          return false;
        },
        mouseout(_view, event) {
          // Stay open while moving within the same link (relatedTarget is still
          // inside an anchor); the card's own onMouseLeave covers leaving it.
          const to = event.relatedTarget as HTMLElement | null;
          if (to?.closest?.('a[href]')) return false;
          window.clearTimeout(tooltipHideRef.current);
          tooltipHideRef.current = window.setTimeout(() => setLinkTooltip(null), 150);
          return false;
        },
      },
    });
    viewRef.current = view;

    // A freshly inserted placeholder block is only laid out on the frame *after*
    // its transaction, so measuring it synchronously (in dispatchTransaction)
    // gives a zero-height box and the popup lands at the block's top edge.
    // Defer *opening* to the next frame — coalesced so a burst of transactions
    // measures once — so the popup settles against the laid-out block.
    let embedSyncFrame = 0;
    const syncEmbedPopups = () => {
      syncImagePopup(view, setImagePopup);
      syncVideoPopup(view, setVideoPopup);
      syncYouTubePopup(view, setYouTubePopup);
      syncVimeoPopup(view, setVimeoPopup);
      syncLoomPopup(view, setLoomPopup);
      syncFilePopup(view, setFilePopup);
    };
    const scheduleEmbedPopupSync = () => {
      cancelAnimationFrame(embedSyncFrame);
      embedSyncFrame = requestAnimationFrame(syncEmbedPopups);
    };
    // Closing needs no measurement, so do it synchronously: a popup whose
    // placeholder is gone (embedded, removed, Escape) vanishes at once instead
    // of lingering a frame until the deferred open/reposition pass.
    const closeVanishedEmbedPopups = () => {
      if (!imagePlaceholderKey.getState(view.state)) setImagePopup(null);
      if (!videoPlaceholderKey.getState(view.state)) setVideoPopup(null);
      if (!youtubePlaceholderKey.getState(view.state)) setYouTubePopup(null);
      if (!vimeoPlaceholderKey.getState(view.state)) setVimeoPopup(null);
      if (!loomPlaceholderKey.getState(view.state)) setLoomPopup(null);
      if (!filePlaceholderKey.getState(view.state)) setFilePopup(null);
    };

    // Reposition floating UI (toolbar, image popup) as the page scrolls/resizes.
    // The link hover card just dismisses — it's re-shown on the next hover.
    const reposition = () => {
      setLinkTooltip(null);
      refreshToolbar(view);
      // The block is already laid out during scroll/resize, so measure now.
      syncEmbedPopups();
      syncDatePopup(view, setDatePopup);
      syncEmojiPopup(view, setEmojiPopup);
    };
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);

    // The drag can end anywhere, so listen on the window. Releasing the button
    // finalizes the selection — show the toolbar for it now. Guarded so that
    // clicks elsewhere (e.g. on the toolbar itself) don't trigger a refresh.
    const finishSelecting = () => {
      if (!selectingRef.current) return;
      selectingRef.current = false;
      refreshToolbar(view);
    };
    window.addEventListener('mouseup', finishSelecting);

    return () => {
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('mouseup', finishSelecting);
      window.clearTimeout(tooltipHideRef.current);
      cancelAnimationFrame(embedSyncFrame);
      view.destroy();
      viewRef.current = null;
    };
    // Created once; later prop changes are read through `propsRef`.
  }, []);

  // Re-run the `editable` predicate when the prop changes between renders.
  useLayoutEffect(() => {
    const view = viewRef.current;
    if (view) view.updateState(view.state);
  }, [props.editable]);

  useImperativeHandle(
    ref,
    (): EditorHandle => ({
      get view() {
        return viewRef.current;
      },
      getHTML() {
        return viewRef.current ? serializeHTML(viewRef.current.state.doc) : '';
      },
      focus() {
        viewRef.current?.focus();
      },
      undo() {
        const view = viewRef.current;
        return view ? undo(view.state, view.dispatch) : false;
      },
      redo() {
        const view = viewRef.current;
        return view ? redo(view.state, view.dispatch) : false;
      },
    }),
    [],
  );

  return (
    <>
      <div ref={mountRef} className={props.className} />
      {menu &&
        createPortal(
          <SlashMenu
            items={filterSlashItems(menu.query)}
            activeIndex={menu.index}
            anchor={{ left: menu.left, top: menu.top, bottom: menu.bottom }}
            onHover={(index) => {
              const view = viewRef.current;
              if (view) {
                view.dispatch(
                  view.state.tr.setMeta(slashMenuKey, {
                    type: 'setIndex',
                    index,
                  }),
                );
              }
            }}
            onSelect={(index) => {
              const view = viewRef.current;
              if (!view) return;
              const item = filterSlashItems(menu.query)[index];
              const state = slashMenuKey.getState(view.state);
              if (item && state?.open) selectSlashItem(view, item, state.data);
            }}
          />,
          document.body,
        )}
      {toolbar &&
        createPortal(
          <FloatingToolbar
            items={TOOLBAR_ITEMS}
            active={toolbar.active}
            position={{ left: toolbar.left, top: toolbar.top }}
            onToggle={(item) => {
              const view = viewRef.current;
              if (view) toggleToolbarMark(view, item.mark);
            }}
            linkActive={toolbar.linkHref != null}
            onEditLink={() => {
              const view = viewRef.current;
              if (!view) return;
              const { from, to } = view.state.selection;
              if (from === to) return;
              const rect = selectionRect(view);
              linkPopupOpenRef.current = true;
              setLinkPopup({
                left: rect.left + rect.width / 2,
                top: rect.bottom + 8,
                from,
                to,
                href: activeLink(view.state),
              });
            }}
            textColor={toolbar.textColor}
            backgroundColor={toolbar.backgroundColor}
            onApplyTextColor={(color) => {
              const view = viewRef.current;
              if (view) applyColor(view, TEXT_COLOR_MARK, color);
            }}
            onApplyBackgroundColor={(color) => {
              const view = viewRef.current;
              if (view) applyColor(view, BACKGROUND_COLOR_MARK, color);
            }}
          />,
          document.body,
        )}
      {linkPopup &&
        createPortal(
          <LinkPopup
            position={{ left: linkPopup.left, top: linkPopup.top }}
            href={linkPopup.href}
            onApply={(url) => {
              const view = viewRef.current;
              // Apply with the freeze still on so the toolbar holds its place
              // through `applyLink`'s refocus — the focus event would otherwise
              // reposition it from a DOM selection ProseMirror hasn't restored
              // yet (it lands in the editor's top-left corner). Lift the freeze
              // and reposition once, now that focus has settled.
              if (view) applyLink(view, linkPopup.from, linkPopup.to, url);
              linkPopupOpenRef.current = false;
              if (view) syncFloatingToolbar(view, isToolbarEnabled(propsRef.current), setToolbar);
              setLinkPopup(null);
            }}
            onClose={() => {
              // Cancel returns to the selection. Same dance as apply: refocus
              // under the freeze, then reposition the toolbar once.
              const view = viewRef.current;
              view?.focus();
              linkPopupOpenRef.current = false;
              if (view) syncFloatingToolbar(view, isToolbarEnabled(propsRef.current), setToolbar);
              setLinkPopup(null);
            }}
          />,
          document.body,
        )}
      {linkTooltip &&
        createPortal(
          <LinkTooltip
            position={{ left: linkTooltip.left, top: linkTooltip.top }}
            href={linkTooltip.href}
            onMouseEnter={() => window.clearTimeout(tooltipHideRef.current)}
            onMouseLeave={() => {
              window.clearTimeout(tooltipHideRef.current);
              tooltipHideRef.current = window.setTimeout(() => setLinkTooltip(null), 150);
            }}
            onEdit={() => {
              linkPopupOpenRef.current = true;
              setLinkPopup({
                left: linkTooltip.left,
                top: linkTooltip.top,
                from: linkTooltip.from,
                to: linkTooltip.to,
                href: linkTooltip.href,
              });
              setLinkTooltip(null);
            }}
          />,
          document.body,
        )}
      {imagePopup &&
        createPortal(
          <ImagePopup
            anchor={{ left: imagePopup.left, top: imagePopup.top, bottom: imagePopup.bottom }}
            onEmbed={(url) => {
              const view = viewRef.current;
              if (view) embedImage(view, url);
            }}
            onClose={() => {
              const view = viewRef.current;
              if (view) closeImagePopup(view);
            }}
          />,
          document.body,
        )}
      {videoPopup &&
        createPortal(
          <VideoPopup
            anchor={{ left: videoPopup.left, top: videoPopup.top, bottom: videoPopup.bottom }}
            onEmbed={(url) => {
              const view = viewRef.current;
              if (view) embedVideo(view, url);
            }}
            onClose={() => {
              const view = viewRef.current;
              if (view) closeVideoPopup(view);
            }}
          />,
          document.body,
        )}
      {youtubePopup &&
        createPortal(
          <YouTubePopup
            anchor={{ left: youtubePopup.left, top: youtubePopup.top, bottom: youtubePopup.bottom }}
            onEmbed={(url) => {
              const view = viewRef.current;
              if (view) embedYouTube(view, url);
            }}
            onClose={() => {
              const view = viewRef.current;
              if (view) closeYouTubePopup(view);
            }}
          />,
          document.body,
        )}
      {vimeoPopup &&
        createPortal(
          <VimeoPopup
            anchor={{ left: vimeoPopup.left, top: vimeoPopup.top, bottom: vimeoPopup.bottom }}
            onEmbed={(url) => {
              const view = viewRef.current;
              if (view) embedVimeo(view, url);
            }}
            onClose={() => {
              const view = viewRef.current;
              if (view) closeVimeoPopup(view);
            }}
          />,
          document.body,
        )}
      {loomPopup &&
        createPortal(
          <LoomPopup
            anchor={{ left: loomPopup.left, top: loomPopup.top, bottom: loomPopup.bottom }}
            onEmbed={(url) => {
              const view = viewRef.current;
              if (view) embedLoom(view, url);
            }}
            onClose={() => {
              const view = viewRef.current;
              if (view) closeLoomPopup(view);
            }}
          />,
          document.body,
        )}
      {filePopup &&
        createPortal(
          <FilePopup
            anchor={{ left: filePopup.left, top: filePopup.top, bottom: filePopup.bottom }}
            onAttach={(url) => {
              const view = viewRef.current;
              if (view) attachFile(view, url);
            }}
            onClose={() => {
              const view = viewRef.current;
              if (view) closeFilePopup(view);
            }}
          />,
          document.body,
        )}
      {datePopup &&
        createPortal(
          <DatePopup
            position={{ left: datePopup.left, top: datePopup.top }}
            value={datePopup.value}
            onSelect={(value) => {
              const view = viewRef.current;
              if (view) setDateValue(view, value);
            }}
            onClose={() => {
              const view = viewRef.current;
              if (view) closeDatePopup(view);
            }}
          />,
          document.body,
        )}
      {emojiPopup &&
        createPortal(
          <EmojiPopup
            position={{ left: emojiPopup.left, top: emojiPopup.top }}
            onSelect={(emoji) => {
              const view = viewRef.current;
              if (view) insertEmoji(view, emoji);
            }}
            onClose={() => {
              const view = viewRef.current;
              if (view) closeEmojiPicker(view);
            }}
          />,
          document.body,
        )}
    </>
  );
});

/** Mirror the plugin's slash-menu state into React for rendering. */
function syncSlashMenu(view: EditorView, setMenu: (menu: MenuRender | null) => void): void {
  const state = slashMenuKey.getState(view.state);
  if (!state?.open) {
    setMenu(null);
    return;
  }
  // `coordsAtPos` can throw if the position isn't laid out yet; fall back to
  // the viewport origin rather than dropping the menu.
  let left = 0;
  let top = 0;
  let bottom = 0;
  try {
    const coords = view.coordsAtPos(state.data.from);
    left = coords.left;
    top = coords.top;
    bottom = coords.bottom;
  } catch {
    /* keep the origin fallback */
  }
  setMenu({ query: state.data.query, index: state.data.index, left, top, bottom });
}

/**
 * Anchor rect (viewport coords) for the placeholder block at `pos`, which its
 * embed popup positions under (or above). Measures the block's rendered box, so
 * the popup clears the whole block: `coordsAtPos` spans only the block's first
 * text line, so its bottom lands inside the block and the popup would cover it.
 * Falls back to caret coords, then the viewport origin, before layout is ready.
 */
function blockAnchor(view: EditorView, pos: number): { left: number; top: number; bottom: number } {
  const dom = view.nodeDOM(pos);
  if (dom instanceof HTMLElement) {
    const rect = dom.getBoundingClientRect();
    return { left: rect.left, top: rect.top, bottom: rect.bottom };
  }
  try {
    const coords = view.coordsAtPos(pos);
    return { left: coords.left, top: coords.top, bottom: coords.bottom };
  } catch {
    return { left: 0, top: 0, bottom: 0 };
  }
}

/** Mirror the image-embed popup state into React, positioned below the block. */
function syncImagePopup(
  view: EditorView,
  setImagePopup: (popup: ImagePopupRender | null) => void,
): void {
  const state = imagePlaceholderKey.getState(view.state);
  setImagePopup(state ? blockAnchor(view, state.pos) : null);
}

/** Mirror the video-embed popup state into React, positioned below the block. */
function syncVideoPopup(
  view: EditorView,
  setVideoPopup: (popup: VideoPopupRender | null) => void,
): void {
  const state = videoPlaceholderKey.getState(view.state);
  setVideoPopup(state ? blockAnchor(view, state.pos) : null);
}

/** Mirror the YouTube-embed popup state into React, positioned below the block. */
function syncYouTubePopup(
  view: EditorView,
  setYouTubePopup: (popup: YouTubePopupRender | null) => void,
): void {
  const state = youtubePlaceholderKey.getState(view.state);
  setYouTubePopup(state ? blockAnchor(view, state.pos) : null);
}

/** Mirror the Vimeo-embed popup state into React, positioned below the block. */
function syncVimeoPopup(
  view: EditorView,
  setVimeoPopup: (popup: VimeoPopupRender | null) => void,
): void {
  const state = vimeoPlaceholderKey.getState(view.state);
  setVimeoPopup(state ? blockAnchor(view, state.pos) : null);
}

/** Mirror the Loom-embed popup state into React, positioned below the block. */
function syncLoomPopup(
  view: EditorView,
  setLoomPopup: (popup: LoomPopupRender | null) => void,
): void {
  const state = loomPlaceholderKey.getState(view.state);
  setLoomPopup(state ? blockAnchor(view, state.pos) : null);
}

/** Mirror the file-attach popup state into React, positioned below the block. */
function syncFilePopup(
  view: EditorView,
  setFilePopup: (popup: FilePopupRender | null) => void,
): void {
  const state = filePlaceholderKey.getState(view.state);
  setFilePopup(state ? blockAnchor(view, state.pos) : null);
}

/** Mirror the date-picker popup state into React, positioned below the chip. */
function syncDatePopup(
  view: EditorView,
  setDatePopup: (popup: DatePopupRender | null) => void,
): void {
  const state = dateKey.getState(view.state);
  if (!state) {
    setDatePopup(null);
    return;
  }
  const value = (view.state.doc.nodeAt(state.pos)?.attrs.value as string) ?? '';
  // `coordsAtPos` can throw before layout; fall back to the viewport origin.
  let left = 0;
  let top = 0;
  try {
    const coords = view.coordsAtPos(state.pos);
    left = coords.left;
    top = coords.bottom + 6;
  } catch {
    /* keep the origin fallback */
  }
  setDatePopup({ left, top, value });
}

/** Mirror the emoji-picker popup state into React, positioned below the caret. */
function syncEmojiPopup(
  view: EditorView,
  setEmojiPopup: (popup: EmojiPopupRender | null) => void,
): void {
  const state = emojiKey.getState(view.state);
  if (!state) {
    setEmojiPopup(null);
    return;
  }
  // `coordsAtPos` can throw before layout; fall back to the viewport origin.
  let left = 0;
  let top = 0;
  try {
    const coords = view.coordsAtPos(state.pos);
    left = coords.left;
    top = coords.bottom + 6;
  } catch {
    /* keep the origin fallback */
  }
  setEmojiPopup({ left, top });
}

/** Whether the floating toolbar is enabled (defaults on). */
function isToolbarEnabled(props: EditorProps): boolean {
  return props.floatingToolbar ?? true;
}

/** Show/position the floating toolbar from the current selection. */
function syncFloatingToolbar(
  view: EditorView,
  visible: boolean,
  setToolbar: (toolbar: ToolbarRender | null) => void,
): void {
  const { state } = view;
  const { selection } = state;
  // The toolbar formats selected *text*, so it shows only for a non-empty text
  // range. A whole-block selection (a NodeSelection — e.g. clicking the block
  // handle, or selecting a leaf like the divider) and a table cell selection
  // (row/column grip, or a drag across cells) belong to block/table controls,
  // not the inline mark toolbar, which is for Bold/Italic, not block
  // actions.
  const isBlockOrCellSelection =
    selection instanceof NodeSelection || selection instanceof CellSelection;
  if (!visible || !view.editable || selection.empty || isBlockOrCellSelection) {
    setToolbar(null);
    return;
  }
  const rect = selectionRect(view);
  const active: Record<string, boolean> = {};
  for (const item of TOOLBAR_ITEMS) {
    active[item.name] = isMarkActive(state, item.mark);
  }
  setToolbar({
    left: rect.left + rect.width / 2,
    top: rect.top,
    active,
    textColor: activeColor(state, TEXT_COLOR_MARK),
    backgroundColor: activeColor(state, BACKGROUND_COLOR_MARK),
    linkHref: activeLink(state),
  });
}

/** Mirror the hovered link into the tooltip state, anchored below the link. */
function showLinkTooltip(
  view: EditorView,
  anchor: Element,
  setLinkTooltip: (tooltip: LinkTooltipRender | null) => void,
): void {
  const href = anchor.getAttribute('href');
  if (!href) return;
  let from = 0;
  let to = 0;
  // `posAtDOM` maps the link element back to its document range so **Edit** can
  // target it; it can throw before layout, in which case Edit just no-ops.
  try {
    const range = linkRangeAt(view.state, view.posAtDOM(anchor, 0));
    if (range) {
      from = range.from;
      to = range.to;
    }
  } catch {
    /* leave the range unset */
  }
  const rect = anchor.getBoundingClientRect();
  setLinkTooltip({ left: rect.left + rect.width / 2, top: rect.bottom + 6, href, from, to });
}

/** Bounding box of the current selection, in viewport coordinates. */
function selectionRect(view: EditorView): {
  left: number;
  top: number;
  bottom: number;
  width: number;
} {
  const domSelection = window.getSelection();
  const range = domSelection?.rangeCount ? domSelection.getRangeAt(0) : null;
  if (range && typeof range.getBoundingClientRect === 'function') {
    const rect = range.getBoundingClientRect();
    if (rect.width || rect.height) {
      return { left: rect.left, top: rect.top, bottom: rect.bottom, width: rect.width };
    }
  }
  // Fallback (empty rect, or no DOM rect support): anchor on the caret.
  try {
    const coords = view.coordsAtPos(view.state.selection.from);
    return { left: coords.left, top: coords.top, bottom: coords.bottom, width: 0 };
  } catch {
    return { left: 0, top: 0, bottom: 0, width: 0 };
  }
}

function parseHTML(html: string): ProseNode {
  const container = document.createElement('div');
  container.innerHTML = html;
  return DOMParser.fromSchema(schema).parse(container);
}

function serializeHTML(doc: ProseNode): string {
  const fragment = DOMSerializer.fromSchema(schema).serializeFragment(doc.content);
  const container = document.createElement('div');
  container.appendChild(fragment);
  return container.innerHTML;
}
