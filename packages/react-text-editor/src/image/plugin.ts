import type { NodeType } from 'prosemirror-model';
import { NodeSelection, Plugin, PluginKey, type EditorState } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';

import { insertMediaPlaceholder } from '../media-placeholder.js';
import { schema } from '../schema.js';
import { ImagePlaceholderView } from './block.js';

function requireNode(name: string): NodeType {
  const type = schema.nodes[name];
  if (!type) {
    throw new Error(`image editing requires a \`${name}\` node in the schema`);
  }
  return type;
}

const imageType = requireNode('image');
const placeholderType = requireNode('image_placeholder');
const paragraphType = requireNode('paragraph');

/** Which placeholder's embed popup is open, mirrored into React for rendering. */
export interface ImagePopupState {
  /** Document position of the open placeholder. */
  pos: number;
}

type Meta = { type: 'open'; pos: number } | { type: 'close' };

export const imagePlaceholderKey = new PluginKey<ImagePopupState | null>('imagePlaceholder');

function placeholderAt(state: EditorState, pos: number): boolean {
  const node = state.doc.nodeAt(pos);
  return node?.type === placeholderType;
}

/** Select the placeholder at `getPos()` and open its embed popup. */
function openImagePopup(view: EditorView, getPos: () => number | undefined): void {
  const pos = getPos();
  if (pos == null) return;
  view.dispatch(
    view.state.tr
      .setSelection(NodeSelection.create(view.state.doc, pos))
      .setMeta(imagePlaceholderKey, { type: 'open', pos }),
  );
}

/**
 * Slash-menu action: replace the `/` range with an image placeholder and open
 * its embed popup straight away, so the user lands on the Link field instead of
 * having to click the block first. A trailing paragraph is added when needed so
 * the caret has somewhere to go after embedding.
 */
export function insertImagePlaceholder(
  view: EditorView,
  range: { from: number; to: number },
): void {
  const { tr, pos } = insertMediaPlaceholder(view, range, placeholderType, paragraphType);
  tr.setMeta(imagePlaceholderKey, { type: 'open', pos });
  view.dispatch(tr.scrollIntoView());
}

/** Replace the open placeholder with an `image` node pointing at `url`. */
export function embedImage(view: EditorView, url: string): void {
  const open = imagePlaceholderKey.getState(view.state);
  if (!open || !placeholderAt(view.state, open.pos)) return;
  const image = imageType.createAndFill({ src: url });
  if (!image) return;
  view.dispatch(
    view.state.tr
      .replaceWith(open.pos, open.pos + 1, image)
      .setMeta(imagePlaceholderKey, { type: 'close' })
      .scrollIntoView(),
  );
  view.focus();
}

/** Dismiss the embed popup without touching the document. */
export function closeImagePopup(view: EditorView): void {
  view.dispatch(view.state.tr.setMeta(imagePlaceholderKey, { type: 'close' }));
}

/**
 * Tracks the open image-embed popup in editor state and renders the
 * `image_placeholder` node view. The popup UI itself lives in React (mirrored
 * from this state, like the slash menu); `Escape` closes it.
 */
export function imagePlaceholderPlugin(): Plugin<ImagePopupState | null> {
  return new Plugin<ImagePopupState | null>({
    key: imagePlaceholderKey,
    state: {
      init: () => null,
      apply(tr, value): ImagePopupState | null {
        const meta = tr.getMeta(imagePlaceholderKey) as Meta | undefined;
        if (meta?.type === 'open') return { pos: meta.pos };
        if (meta?.type === 'close' || !value) return null;
        // Follow the placeholder across edits; close once it's gone (e.g. after
        // embedding, or if the user deletes it).
        const pos = tr.mapping.map(value.pos, -1);
        if (tr.doc.nodeAt(pos)?.type !== placeholderType) return null;
        return pos === value.pos ? value : { pos };
      },
    },
    props: {
      nodeViews: {
        image_placeholder: (_node, view, getPos) =>
          new ImagePlaceholderView(() => openImagePopup(view, getPos)),
      },
      handleKeyDown(view, event) {
        if (event.key !== 'Escape' || !imagePlaceholderKey.getState(view.state)) {
          return false;
        }
        closeImagePopup(view);
        return true;
      },
    },
  });
}
