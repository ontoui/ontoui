import type { NodeType } from 'prosemirror-model';
import { Plugin, PluginKey, TextSelection, type EditorState } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';

import { schema } from '../schema.js';
import { DateChipView } from './chip.js';
import { todayISO } from './spec.js';

function requireNode(name: string): NodeType {
  const type = schema.nodes[name];
  if (!type) {
    throw new Error(`date chips require a \`${name}\` node in the schema`);
  }
  return type;
}

const dateType = requireNode('date');

/** Which date chip's picker popup is open, mirrored into React for rendering. */
export interface DatePopupState {
  /** Document position of the open chip. */
  pos: number;
}

type Meta = { type: 'open'; pos: number } | { type: 'close' };

export const dateKey = new PluginKey<DatePopupState | null>('date');

function dateAt(state: EditorState, pos: number): boolean {
  return state.doc.nodeAt(pos)?.type === dateType;
}

/** Open the picker popup for the chip at `getPos()`. */
function openDatePopup(view: EditorView, getPos: () => number | undefined): void {
  const pos = getPos();
  if (pos == null) return;
  view.dispatch(view.state.tr.setMeta(dateKey, { type: 'open', pos }));
}

/**
 * Slash-menu action: replace the `/` range with a date chip defaulting to
 * today, then drop the caret right after it so typing continues. The chip is
 * usable immediately; clicking it opens the picker to change the date.
 */
export function insertDateChip(view: EditorView, range: { from: number; to: number }): void {
  const { tr } = view.state;
  tr.delete(range.from, range.to);
  const at = tr.selection.from;
  tr.replaceSelectionWith(dateType.create({ value: todayISO() }), false);
  // The chip is one inline position wide; land the caret just past it.
  tr.setSelection(TextSelection.create(tr.doc, at + 1));
  view.dispatch(tr.scrollIntoView());
}

/** Set the open chip's date to `value` (a `YYYY-MM-DD` string) and close. */
export function setDateValue(view: EditorView, value: string): void {
  const open = dateKey.getState(view.state);
  if (!open || !dateAt(view.state, open.pos)) return;
  view.dispatch(
    view.state.tr
      .setNodeAttribute(open.pos, 'value', value)
      .setMeta(dateKey, { type: 'close' })
      .scrollIntoView(),
  );
  view.focus();
}

/** Dismiss the picker popup without changing the chip. */
export function closeDatePopup(view: EditorView): void {
  view.dispatch(view.state.tr.setMeta(dateKey, { type: 'close' }));
}

/**
 * Tracks the open date-picker popup in editor state and renders the `date`
 * chip's node view. The popup UI itself lives in React (mirrored from this
 * state, like the slash menu); `Escape` closes it.
 */
export function datePlugin(): Plugin<DatePopupState | null> {
  return new Plugin<DatePopupState | null>({
    key: dateKey,
    state: {
      init: () => null,
      apply(tr, value): DatePopupState | null {
        const meta = tr.getMeta(dateKey) as Meta | undefined;
        if (meta?.type === 'open') return { pos: meta.pos };
        if (meta?.type === 'close' || !value) return null;
        // Follow the chip across edits; close once it's gone.
        const pos = tr.mapping.map(value.pos, -1);
        if (tr.doc.nodeAt(pos)?.type !== dateType) return null;
        return pos === value.pos ? value : { pos };
      },
    },
    props: {
      nodeViews: {
        date: (node, view, getPos) => new DateChipView(node, () => openDatePopup(view, getPos)),
      },
      handleKeyDown(view, event) {
        if (event.key !== 'Escape' || !dateKey.getState(view.state)) {
          return false;
        }
        closeDatePopup(view);
        return true;
      },
    },
  });
}
