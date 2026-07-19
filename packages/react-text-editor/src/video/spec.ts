import type { NodeSpec } from 'prosemirror-model';

/**
 * The embedded `video` node: a player for an embedded video URL.
 *
 * There's no prosemirror-image-plugin behind this (no resize/align/upload) — a
 * video is just a `<video controls>` leaf with a single `src` attribute. It's
 * kept entirely separate from the image node on purpose: the two are expected
 * to diverge (notably their popups), so they don't share code.
 */
export const videoSpec: NodeSpec = {
  group: 'block',
  atom: true,
  selectable: true,
  draggable: false,
  attrs: { src: { default: '' } },
  parseDOM: [
    {
      tag: 'video[data-video]',
      getAttrs(dom) {
        return { src: (dom as HTMLElement).getAttribute('src') ?? '' };
      },
    },
  ],
  toDOM(node) {
    return [
      'video',
      {
        'data-video': '',
        src: node.attrs.src as string,
        class: 'pm-video',
        controls: '',
        // Never let a video overflow its block; scale to the container width
        // and keep the intrinsic aspect ratio.
        style: 'max-width: 100%; height: auto;',
      },
    ];
  },
};

/**
 * The empty "Add video" block the slash menu inserts. Clicking it opens the
 * embed popup, which swaps it for a real `video` node. It's an atom leaf so it
 * behaves as a single selectable unit and never holds a caret.
 */
export const videoPlaceholderSpec: NodeSpec = {
  group: 'block',
  atom: true,
  selectable: true,
  draggable: false,
  parseDOM: [{ tag: 'div[data-video-placeholder]' }],
  toDOM: () => ['div', { 'data-video-placeholder': '' }],
};
