import type { NodeType } from 'prosemirror-model';
import { NodeSelection, Plugin, PluginKey, type EditorState } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';

import { insertMediaPlaceholder } from '../media-placeholder.js';
import { schema } from '../schema.js';
import { VideoPlaceholderView } from './block.js';

function requireNode(name: string): NodeType {
  const type = schema.nodes[name];
  if (!type) {
    throw new Error(`video editing requires a \`${name}\` node in the schema`);
  }
  return type;
}

const videoType = requireNode('video');
const placeholderType = requireNode('video_placeholder');
const paragraphType = requireNode('paragraph');

/** Which placeholder's embed popup is open, mirrored into React for rendering. */
export interface VideoPopupState {
  /** Document position of the open placeholder. */
  pos: number;
}

type Meta = { type: 'open'; pos: number } | { type: 'close' };

export const videoPlaceholderKey = new PluginKey<VideoPopupState | null>('videoPlaceholder');

function placeholderAt(state: EditorState, pos: number): boolean {
  const node = state.doc.nodeAt(pos);
  return node?.type === placeholderType;
}

/** Select the placeholder at `getPos()` and open its embed popup. */
function openVideoPopup(view: EditorView, getPos: () => number | undefined): void {
  const pos = getPos();
  if (pos == null) return;
  view.dispatch(
    view.state.tr
      .setSelection(NodeSelection.create(view.state.doc, pos))
      .setMeta(videoPlaceholderKey, { type: 'open', pos }),
  );
}

/**
 * Slash-menu action: replace the `/` range with a video placeholder and open
 * its embed popup straight away, so the user lands on the Link field instead of
 * having to click the block first. A trailing paragraph is added when needed so
 * the caret has somewhere to go after embedding.
 */
export function insertVideoPlaceholder(
  view: EditorView,
  range: { from: number; to: number },
): void {
  const { tr, pos } = insertMediaPlaceholder(view, range, placeholderType, paragraphType);
  tr.setMeta(videoPlaceholderKey, { type: 'open', pos });
  view.dispatch(tr.scrollIntoView());
}

/** Replace the open placeholder with a `video` node pointing at `url`. */
export function embedVideo(view: EditorView, url: string): void {
  const open = videoPlaceholderKey.getState(view.state);
  if (!open || !placeholderAt(view.state, open.pos)) return;
  const video = videoType.createAndFill({ src: url });
  if (!video) return;
  view.dispatch(
    view.state.tr
      .replaceWith(open.pos, open.pos + 1, video)
      .setMeta(videoPlaceholderKey, { type: 'close' })
      .scrollIntoView(),
  );
  view.focus();
}

/** Dismiss the embed popup without touching the document. */
export function closeVideoPopup(view: EditorView): void {
  view.dispatch(view.state.tr.setMeta(videoPlaceholderKey, { type: 'close' }));
}

/**
 * Tracks the open video-embed popup in editor state and renders the
 * `video_placeholder` node view. The popup UI itself lives in React (mirrored
 * from this state, like the slash menu); `Escape` closes it.
 */
export function videoPlaceholderPlugin(): Plugin<VideoPopupState | null> {
  return new Plugin<VideoPopupState | null>({
    key: videoPlaceholderKey,
    state: {
      init: () => null,
      apply(tr, value): VideoPopupState | null {
        const meta = tr.getMeta(videoPlaceholderKey) as Meta | undefined;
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
        video_placeholder: (_node, view, getPos) =>
          new VideoPlaceholderView(() => openVideoPopup(view, getPos)),
      },
      handleKeyDown(view, event) {
        if (event.key !== 'Escape' || !videoPlaceholderKey.getState(view.state)) {
          return false;
        }
        closeVideoPopup(view);
        return true;
      },
    },
  });
}
