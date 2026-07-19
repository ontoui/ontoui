import { createEmbedPlaceholderSpec, createEmbedSpec } from '../embed/spec.js';

/**
 * The embedded `youtube` node and its "Add YouTube video" placeholder, built
 * from the shared iframe-embed factory (see `../embed/spec.ts`). YouTube can
 * only be embedded via its iframe player, so the `src` is expected to be an
 * embeddable URL (`https://www.youtube.com/embed/…`); see `toYouTubeEmbedUrl`
 * in `./plugin.ts` for the normalization applied on embed.
 */
export const youtubeSpec = createEmbedSpec('data-youtube', 'pm-youtube');

export const youtubePlaceholderSpec = createEmbedPlaceholderSpec('data-youtube-placeholder');
