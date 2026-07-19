import type { NodeSpec } from 'prosemirror-model';

/**
 * Shared node-spec factories for iframe-based embed providers (YouTube, Vimeo).
 *
 * These providers can only be embedded through an `<iframe>` player and share
 * an identical node shape — a single `src` attribute and a 16:9 responsive
 * frame — so they're built from one factory instead of copied. This is kept
 * deliberately separate from the `video`/`image` nodes, which stand alone and
 * are expected to diverge.
 */

/**
 * An embedded iframe player node (e.g. `youtube`, `vimeo`). `dataAttr` marks
 * the iframe in the DOM so it round-trips through parse/serialize, and
 * `className` is the CSS hook for the rendered frame.
 */
export function createEmbedSpec(dataAttr: string, className: string): NodeSpec {
  return {
    group: 'block',
    atom: true,
    selectable: true,
    draggable: false,
    attrs: { src: { default: '' } },
    parseDOM: [
      {
        tag: `iframe[${dataAttr}]`,
        getAttrs(dom) {
          return { src: (dom as HTMLElement).getAttribute('src') ?? '' };
        },
      },
    ],
    toDOM(node) {
      return [
        'iframe',
        {
          [dataAttr]: '',
          src: node.attrs.src as string,
          class: className,
          // Standard embed permissions plus fullscreen; a provider simply
          // ignores any it doesn't use.
          allow:
            'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen',
          allowfullscreen: '',
          // Fill the block width and keep a 16:9 player; never overflow.
          style: 'width: 100%; max-width: 100%; aspect-ratio: 16 / 9; border: 0;',
        },
      ];
    },
  };
}

/**
 * The empty "Add …" placeholder block the slash menu inserts. Clicking it opens
 * the embed popup, which swaps it for a real player node. It's an atom leaf so
 * it behaves as a single selectable unit and never holds a caret. `dataAttr`
 * marks the placeholder div in the DOM.
 */
export function createEmbedPlaceholderSpec(dataAttr: string): NodeSpec {
  return {
    group: 'block',
    atom: true,
    selectable: true,
    draggable: false,
    parseDOM: [{ tag: `div[${dataAttr}]` }],
    toDOM: () => ['div', { [dataAttr]: '' }],
  };
}
