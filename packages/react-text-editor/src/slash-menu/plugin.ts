import { Plugin, PluginKey, type EditorState } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';

import { filterSlashItems, type SlashItem } from './items.js';

/** State of an open slash menu, mirrored into React for rendering. */
export interface SlashMenuOpen {
  /** Position of the triggering `/`. */
  from: number;
  /** Position of the caret (end of the query). */
  to: number;
  /** Text typed after the `/`. */
  query: string;
  /** Highlighted entry in the *filtered* item list. */
  index: number;
}

type PluginState =
  | { open: true; data: SlashMenuOpen }
  | { open: false; dismissedFrom: number | null };

type Meta = { type: 'setIndex'; index: number } | { type: 'close' };

export const slashMenuKey = new PluginKey<PluginState>('slashMenu');

/** A `/` at block start or after whitespace, followed by the query. */
const TRIGGER = /(?:^|\s)\/([^\s/]*)$/;

/** Detect an active slash trigger at the caret, or `null` if there isn't one. */
function readContext(state: EditorState): { from: number; to: number; query: string } | null {
  const { selection } = state;
  if (!selection.empty) return null;

  const { $from } = selection;
  const parent = $from.parent;
  // Skip non-text blocks and code blocks, where `/` is just a character.
  if (!parent.isTextblock || parent.type.spec.code) return null;

  const textBefore = parent.textBetween(0, $from.parentOffset, '\n', '￼');
  const match = TRIGGER.exec(textBefore);
  if (!match) return null;

  const query = match[1] ?? '';
  return { from: $from.pos - query.length - 1, to: $from.pos, query };
}

function clampIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return Math.max(0, Math.min(index, count - 1));
}

/**
 * Tracks the slash menu inside editor state: it derives the open/query state
 * from the document on every transaction, remembers the highlighted index, and
 * stays dismissed (after Escape) until the triggering `/` is gone.
 */
export function slashMenuPlugin(): Plugin<PluginState> {
  return new Plugin<PluginState>({
    key: slashMenuKey,
    state: {
      init(): PluginState {
        return { open: false, dismissedFrom: null };
      },
      apply(tr, value, _oldState, newState): PluginState {
        const meta = tr.getMeta(slashMenuKey) as Meta | undefined;

        if (meta?.type === 'close') {
          return {
            open: false,
            dismissedFrom: value.open ? value.data.from : value.dismissedFrom,
          };
        }

        const ctx = readContext(newState);
        if (!ctx) return { open: false, dismissedFrom: null };

        const items = filterSlashItems(ctx.query);
        if (items.length === 0) {
          // Nothing matches; preserve a dismissal for the same `/`, else close.
          const dismissedFrom = !value.open && value.dismissedFrom === ctx.from ? ctx.from : null;
          return { open: false, dismissedFrom };
        }

        // Stay dismissed until the user removes the triggering `/`.
        if (!value.open && value.dismissedFrom === ctx.from) {
          return value;
        }

        const keepIndex = value.open && value.data.query === ctx.query;
        const prevIndex = keepIndex ? value.data.index : 0;
        const index =
          meta?.type === 'setIndex'
            ? clampIndex(meta.index, items.length)
            : clampIndex(prevIndex, items.length);

        return {
          open: true,
          data: { from: ctx.from, to: ctx.to, query: ctx.query, index },
        };
      },
    },
    props: {
      handleKeyDown(view, event) {
        const value = slashMenuKey.getState(view.state);
        if (!value?.open) return false;

        const items = filterSlashItems(value.data.query);
        if (items.length === 0) return false;

        const { index } = value.data;
        switch (event.key) {
          case 'ArrowDown':
          case 'Tab':
            setIndex(view, (index + 1) % items.length);
            return true;
          case 'ArrowUp':
            setIndex(view, (index - 1 + items.length) % items.length);
            return true;
          case 'Enter': {
            const item = items[index];
            if (item) selectSlashItem(view, item, value.data);
            return true;
          }
          case 'Escape':
            view.dispatch(view.state.tr.setMeta(slashMenuKey, { type: 'close' }));
            return true;
          default:
            return false;
        }
      },
    },
  });
}

function setIndex(view: EditorView, index: number): void {
  view.dispatch(view.state.tr.setMeta(slashMenuKey, { type: 'setIndex', index }));
}

/** Run an item against the live caret position, then restore focus. */
export function selectSlashItem(view: EditorView, item: SlashItem, data: SlashMenuOpen): void {
  item.run(view, { from: data.from, to: view.state.selection.from });
  view.focus();
}
