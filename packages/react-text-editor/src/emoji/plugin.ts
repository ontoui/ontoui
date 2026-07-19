import { Plugin, PluginKey, TextSelection } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';

/** Which emoji picker is open, mirrored into React for rendering. */
export interface EmojiPickerState {
  /** Document position where the chosen emoji will be inserted. */
  pos: number;
}

type Meta = { type: 'open'; pos: number } | { type: 'close' };

export const emojiKey = new PluginKey<EmojiPickerState | null>('emoji');

/**
 * Slash-menu action: replace the `/emoji` range, then open the emoji picker at
 * the caret. Picking an emoji drops its character inline as plain text, so
 * it needs no schema node of its own.
 */
export function openEmojiPicker(view: EditorView, range: { from: number; to: number }): void {
  const tr = view.state.tr.delete(range.from, range.to);
  view.dispatch(tr.setMeta(emojiKey, { type: 'open', pos: range.from }));
}

/**
 * Insert `emoji` (a native character) at the tracked caret, then close. The
 * caret lands just past the emoji so typing continues. No `scrollIntoView`: the
 * insertion point is already where the user was typing, hence on screen.
 */
export function insertEmoji(view: EditorView, emoji: string): void {
  const open = emojiKey.getState(view.state);
  if (!open) return;
  const tr = view.state.tr.insertText(emoji, open.pos);
  tr.setSelection(TextSelection.create(tr.doc, open.pos + emoji.length));
  tr.setMeta(emojiKey, { type: 'close' });
  view.dispatch(tr);
  view.focus();
}

/** Dismiss the picker without inserting anything. */
export function closeEmojiPicker(view: EditorView): void {
  view.dispatch(view.state.tr.setMeta(emojiKey, { type: 'close' }));
}

/**
 * Tracks the open emoji-picker popup in editor state. The popup UI itself lives
 * in React (mirrored from this state, like the date picker and slash menu);
 * `Escape` closes it.
 */
export function emojiPlugin(): Plugin<EmojiPickerState | null> {
  return new Plugin<EmojiPickerState | null>({
    key: emojiKey,
    state: {
      init: () => null,
      apply(tr, value): EmojiPickerState | null {
        const meta = tr.getMeta(emojiKey) as Meta | undefined;
        if (meta?.type === 'open') return { pos: meta.pos };
        if (meta?.type === 'close' || !value) return null;
        // Follow the insertion point across edits; close nothing, just track.
        const pos = tr.mapping.map(value.pos);
        return pos === value.pos ? value : { pos };
      },
    },
    props: {
      handleKeyDown(view, event) {
        if (event.key !== 'Escape' || !emojiKey.getState(view.state)) {
          return false;
        }
        closeEmojiPicker(view);
        return true;
      },
    },
  });
}
