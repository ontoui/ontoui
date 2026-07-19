import type { NodeSpec } from 'prosemirror-model';

/**
 * The embedded `file` node: a link to an attached file, rendered as a chip.
 *
 * Unlike the image node there's no preview — a file is just a labelled link, so
 * this is a plain atom leaf with a single `href` attribute and none of the
 * prosemirror-image-plugin machinery behind it.
 */
export const fileSpec: NodeSpec = {
  group: 'block',
  atom: true,
  selectable: true,
  draggable: false,
  attrs: { href: { default: '' } },
  parseDOM: [
    {
      tag: 'a[data-file]',
      getAttrs(dom) {
        return { href: (dom as HTMLElement).getAttribute('href') ?? '' };
      },
    },
  ],
  toDOM(node) {
    const href = node.attrs.href as string;
    return [
      'a',
      {
        'data-file': '',
        href,
        class: 'pm-file',
        target: '_blank',
        rel: 'noopener noreferrer',
      },
      fileLabel(href),
    ];
  },
};

/**
 * The empty "Add file" block the slash menu inserts. Clicking it opens the
 * attach popup, which swaps it for a real `file` node. It's an atom leaf so it
 * behaves as a single selectable unit and never holds a caret.
 */
export const filePlaceholderSpec: NodeSpec = {
  group: 'block',
  atom: true,
  selectable: true,
  draggable: false,
  parseDOM: [{ tag: 'div[data-file-placeholder]' }],
  toDOM: () => ['div', { 'data-file-placeholder': '' }],
};

/** Last path segment of `href` (the filename), falling back to the raw href. */
export function fileLabel(href: string): string {
  if (!href) return 'File';
  try {
    // A base lets relative URLs parse too; we only read the pathname.
    const { pathname } = new URL(href, 'http://localhost');
    const name = pathname.split('/').filter(Boolean).pop();
    return name ? decodeURIComponent(name) : href;
  } catch {
    return href;
  }
}
