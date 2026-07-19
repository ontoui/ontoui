import { createEmbedPlaceholderSpec, createEmbedSpec } from '../embed/spec.js';

/**
 * The embedded `vimeo` node and its "Add Vimeo video" placeholder, built from
 * the shared iframe-embed factory (see `../embed/spec.ts`). Vimeo can only be
 * embedded via its iframe player, so the `src` is expected to be a player URL
 * (`https://player.vimeo.com/video/…`); see `toVimeoEmbedUrl` in `./plugin.ts`
 * for the normalization applied on embed.
 */
export const vimeoSpec = createEmbedSpec('data-vimeo', 'pm-vimeo');

export const vimeoPlaceholderSpec = createEmbedPlaceholderSpec('data-vimeo-placeholder');
