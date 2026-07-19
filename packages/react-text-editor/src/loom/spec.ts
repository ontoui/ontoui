import { createEmbedPlaceholderSpec, createEmbedSpec } from '../embed/spec.js';

/**
 * The embedded `loom` node and its "Add Loom video" placeholder, built from the
 * shared iframe-embed factory (see `../embed/spec.ts`). Loom can only be
 * embedded via its iframe player, so the `src` is expected to be an embed URL
 * (`https://www.loom.com/embed/…`); see `toLoomEmbedUrl` in `./plugin.ts` for
 * the normalization applied on embed.
 */
export const loomSpec = createEmbedSpec('data-loom', 'pm-loom');

export const loomPlaceholderSpec = createEmbedPlaceholderSpec('data-loom-placeholder');
