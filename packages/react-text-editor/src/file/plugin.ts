import type { NodeType } from 'prosemirror-model';
import { NodeSelection, Plugin, PluginKey, type EditorState } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';

import { insertMediaPlaceholder } from '../media-placeholder.js';
import { schema } from '../schema.js';
import { FilePlaceholderView } from './block.js';

function requireNode(name: string): NodeType {
  const type = schema.nodes[name];
  if (!type) {
    throw new Error(`file editing requires a \`${name}\` node in the schema`);
  }
  return type;
}

const fileType = requireNode('file');
const placeholderType = requireNode('file_placeholder');
const paragraphType = requireNode('paragraph');

/** Which placeholder's attach popup is open, mirrored into React for rendering. */
export interface FilePopupState {
  /** Document position of the open placeholder. */
  pos: number;
}

type Meta = { type: 'open'; pos: number } | { type: 'close' };

export const filePlaceholderKey = new PluginKey<FilePopupState | null>('filePlaceholder');

function placeholderAt(state: EditorState, pos: number): boolean {
  const node = state.doc.nodeAt(pos);
  return node?.type === placeholderType;
}

/** Select the placeholder at `getPos()` and open its attach popup. */
function openFilePopup(view: EditorView, getPos: () => number | undefined): void {
  const pos = getPos();
  if (pos == null) return;
  view.dispatch(
    view.state.tr
      .setSelection(NodeSelection.create(view.state.doc, pos))
      .setMeta(filePlaceholderKey, { type: 'open', pos }),
  );
}

/**
 * Slash-menu action: replace the `/` range with a file placeholder and open its
 * attach popup straight away, so the user lands on the Link field instead of
 * having to click the block first. A trailing paragraph is added when needed so
 * the caret has somewhere to go after attaching.
 */
export function insertFilePlaceholder(view: EditorView, range: { from: number; to: number }): void {
  const { tr, pos } = insertMediaPlaceholder(view, range, placeholderType, paragraphType);
  tr.setMeta(filePlaceholderKey, { type: 'open', pos });
  view.dispatch(tr.scrollIntoView());
}

/** Replace the open placeholder with a `file` node pointing at `url`. */
export function attachFile(view: EditorView, url: string): void {
  const open = filePlaceholderKey.getState(view.state);
  if (!open || !placeholderAt(view.state, open.pos)) return;
  const file = fileType.createAndFill({ href: url });
  if (!file) return;
  view.dispatch(
    view.state.tr
      .replaceWith(open.pos, open.pos + 1, file)
      .setMeta(filePlaceholderKey, { type: 'close' })
      .scrollIntoView(),
  );
  view.focus();
}

/** Dismiss the attach popup without touching the document. */
export function closeFilePopup(view: EditorView): void {
  view.dispatch(view.state.tr.setMeta(filePlaceholderKey, { type: 'close' }));
}

/**
 * Tracks the open file-attach popup in editor state and renders the
 * `file_placeholder` node view. The popup UI itself lives in React (mirrored
 * from this state, like the slash menu); `Escape` closes it.
 */
export function filePlaceholderPlugin(): Plugin<FilePopupState | null> {
  return new Plugin<FilePopupState | null>({
    key: filePlaceholderKey,
    state: {
      init: () => null,
      apply(tr, value): FilePopupState | null {
        const meta = tr.getMeta(filePlaceholderKey) as Meta | undefined;
        if (meta?.type === 'open') return { pos: meta.pos };
        if (meta?.type === 'close' || !value) return null;
        // Follow the placeholder across edits; close once it's gone (e.g. after
        // attaching, or if the user deletes it).
        const pos = tr.mapping.map(value.pos, -1);
        if (tr.doc.nodeAt(pos)?.type !== placeholderType) return null;
        return pos === value.pos ? value : { pos };
      },
    },
    props: {
      nodeViews: {
        file_placeholder: (_node, view, getPos) =>
          new FilePlaceholderView(() => openFilePopup(view, getPos)),
      },
      handleKeyDown(view, event) {
        if (event.key !== 'Escape' || !filePlaceholderKey.getState(view.state)) {
          return false;
        }
        closeFilePopup(view);
        return true;
      },
    },
  });
}
