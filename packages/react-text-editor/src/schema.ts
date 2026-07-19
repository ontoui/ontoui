import { updateImageNode } from 'prosemirror-image-plugin';
import { Schema, type MarkSpec } from 'prosemirror-model';
import { schema as basicSchema } from 'prosemirror-schema-basic';
import { addListNodes } from 'prosemirror-schema-list';

import { columnSpec, columnsSpec } from './columns/spec.js';
import { dateSpec } from './date/spec.js';
import { filePlaceholderSpec, fileSpec } from './file/spec.js';
import { imagePlaceholderSpec, imageSettings } from './image/spec.js';
import { loomPlaceholderSpec, loomSpec } from './loom/spec.js';
import { tableSchemaNodes } from './table/spec.js';
import { videoPlaceholderSpec, videoSpec } from './video/spec.js';
import { vimeoPlaceholderSpec, vimeoSpec } from './vimeo/spec.js';
import { youtubePlaceholderSpec, youtubeSpec } from './youtube/spec.js';

/** `<u>` — not part of the basic schema, added for the toolbar. */
const underline: MarkSpec = {
  parseDOM: [
    { tag: 'u' },
    { style: 'text-decoration=underline' },
    { style: 'text-decoration-line=underline' },
  ],
  toDOM() {
    return ['u', 0];
  },
};

/** `<s>` — not part of the basic schema, added for the toolbar. */
const strikethrough: MarkSpec = {
  parseDOM: [
    { tag: 's' },
    { tag: 'del' },
    { tag: 'strike' },
    { style: 'text-decoration=line-through' },
    { style: 'text-decoration-line=line-through' },
  ],
  toDOM() {
    return ['s', 0];
  },
};

/**
 * Inline foreground color (a "Text color" mark). Matched off the CSS
 * `color` declaration (a `style` rule, not a `tag` rule, so it composes with
 * {@link backgroundColor} on the same `<span>`) and serialized back the same
 * way, so it round-trips with no external CSS.
 */
const textColor: MarkSpec = {
  attrs: { color: {} },
  parseDOM: [
    {
      style: 'color',
      getAttrs: (value) => (value ? { color: value as string } : false),
    },
  ],
  toDOM(mark) {
    return ['span', { style: `color: ${mark.attrs.color as string}` }, 0];
  },
};

/** Inline highlight (a "Background color" mark). See {@link textColor}. */
const backgroundColor: MarkSpec = {
  attrs: { color: {} },
  parseDOM: [
    {
      style: 'background-color',
      getAttrs: (value) => (value ? { color: value as string } : false),
    },
  ],
  toDOM(mark) {
    return ['span', { style: `background-color: ${mark.attrs.color as string}` }, 0];
  },
};

/**
 * Default editor schema: the basic ProseMirror schema extended with
 * ordered/bullet list support, `underline`/`strikethrough` marks, the
 * `textColor`/`backgroundColor` color marks, the
 * prosemirror-image-plugin image node, an `image_placeholder` block for the
 * "Add image" flow, a `file`/`file_placeholder` pair for the
 * analogous "Add file" flow, a `video`/`video_placeholder` pair for the
 * "Add video" flow, `youtube`/`vimeo`/`loom` placeholder pairs for the
 * "Add YouTube/Vimeo/Loom video" flows, an inline `date` chip node, a
 * `columns`/`column` pair for the side-by-side column layout, and
 * the prosemirror-tables `table`/`table_row`/`table_cell`/`table_header` nodes
 * for the table block.
 *
 * This is intentionally minimal for now — node and mark definitions will
 * eventually be contributed by extensions rather than hard-coded here.
 */
let nodes = addListNodes(basicSchema.spec.nodes, 'paragraph block*', 'block');
nodes = updateImageNode(nodes, imageSettings);
nodes = nodes.append({ image_placeholder: imagePlaceholderSpec });
nodes = nodes.append({ file: fileSpec, file_placeholder: filePlaceholderSpec });
nodes = nodes.append({
  video: videoSpec,
  video_placeholder: videoPlaceholderSpec,
});
nodes = nodes.append({
  youtube: youtubeSpec,
  youtube_placeholder: youtubePlaceholderSpec,
});
nodes = nodes.append({
  vimeo: vimeoSpec,
  vimeo_placeholder: vimeoPlaceholderSpec,
});
nodes = nodes.append({ loom: loomSpec, loom_placeholder: loomPlaceholderSpec });
nodes = nodes.append({ date: dateSpec });
nodes = nodes.append({ columns: columnsSpec, column: columnSpec });
nodes = nodes.append(tableSchemaNodes);

// Annotate explicitly: the inferred type otherwise references `orderedmap`
// via a non-portable path under pnpm's node_modules and breaks .d.ts rollup.
export const schema: Schema = new Schema({
  nodes,
  marks: basicSchema.spec.marks.append({
    underline,
    strikethrough,
    textColor,
    backgroundColor,
  }),
});
