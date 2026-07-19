import { AlignCenter, AlignLeft, AlignRight, type LucideIcon } from 'lucide-react';
import { defaultSettings, type ImagePluginSettings } from 'prosemirror-image-plugin';
import type { NodeSpec } from 'prosemirror-model';
import { DecorationSet } from 'prosemirror-view';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

/**
 * The alignment buttons our overlay shows, in display order. The plugin's
 * fourth option (full width) is omitted — embedded images already span the
 * block — and `align` matches the plugin's `imageAlign` values, which the
 * default `updateOverlay` looks up via the `imagealign` attribute to wire each
 * button's click.
 */
const alignButtons: ReadonlyArray<{
  align: string;
  label: string;
  icon: LucideIcon;
}> = [
  { align: 'left', label: 'Align left', icon: AlignLeft },
  { align: 'center', label: 'Align center', icon: AlignCenter },
  { align: 'right', label: 'Align right', icon: AlignRight },
];

/**
 * Pre-rendered SVG markup for each icon. lucide ships React components, but the
 * overlay is plain DOM (the plugin builds it with `createElement`), so we render
 * each icon to a static string once and set it as the button's `innerHTML`.
 */
const iconMarkup = new Map(
  alignButtons.map(({ align, icon }) => [
    align,
    renderToStaticMarkup(createElement(icon, { size: 16, 'aria-hidden': true })),
  ]),
);

/** Build the hover overlay: lucide alignment icons instead of the plugin's
 *  default text buttons. Each carries the `imagealign` attribute the default
 *  `updateOverlay` uses to attach its click handler. */
function createImageOverlay(): HTMLDivElement {
  const overlay = document.createElement('div');
  overlay.className = 'imagePluginOverlay';
  for (const { align, label } of alignButtons) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('imagealign', align);
    button.title = label;
    button.setAttribute('aria-label', label);
    button.innerHTML = iconMarkup.get(align) ?? '';
    overlay.appendChild(button);
  }
  return overlay;
}

/**
 * Settings shared by the schema (`updateImageNode`) and the runtime
 * (`imagePlugin`). They must be the same object/shape in both places, so this
 * module is imported by `schema.ts` *and* the image plugin.
 *
 * We keep the library defaults (block image, resize handles) but drop the
 * caption field — an embedded image is a clean leaf block here.
 */
export const imageSettings: ImagePluginSettings = {
  ...defaultSettings,
  hasTitle: false,
  // Swap the plugin's text align buttons ("left"/"center"/"right") for lucide
  // icons; the default `updateOverlay` still wires their clicks by attribute.
  createOverlay: createImageOverlay,
  // The library's default `createDecorations` surfaces async-upload preview
  // placeholders built with its *own* prosemirror-view copy. We don't use
  // uploads, and mixing a second `DecorationSet` class into the view's
  // decoration pipeline throws ("cannot read 'localsInner' of undefined"), so
  // return our own empty set and keep a single class in play.
  createDecorations: () => DecorationSet.empty,
};

/**
 * The empty "Add image" block the slash menu inserts. Clicking it opens the
 * embed popup, which swaps it for a real `image` node. It's an atom leaf so it
 * behaves as a single selectable unit and never holds a caret.
 */
export const imagePlaceholderSpec: NodeSpec = {
  group: 'block',
  atom: true,
  selectable: true,
  draggable: false,
  parseDOM: [{ tag: 'div[data-image-placeholder]' }],
  toDOM: () => ['div', { 'data-image-placeholder': '' }],
};
