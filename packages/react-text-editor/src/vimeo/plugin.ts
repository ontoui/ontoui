import { VimeoIcon } from '../brand-icons.js';
import { createEmbedModule } from '../embed/plugin.js';

/**
 * Normalize a Vimeo URL to its embeddable `player.vimeo.com/video/<id>` form.
 * Accepts the common share shapes (`vimeo.com/<id>`, channel/group paths, and
 * unlisted `vimeo.com/<id>/<hash>` links) and passes through player URLs — or
 * anything we can't parse — unchanged.
 *
 * A bare `vimeo.com/<id>` link can't be framed directly, so converting it here
 * is what makes the single-field popup actually produce a working embed. An
 * unlisted video's privacy hash is carried over as the `h` query param.
 */
export function toVimeoEmbedUrl(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'player.vimeo.com') return url; // already an embed URL
    if (host !== 'vimeo.com') return url;
    const segments = u.pathname.split('/').filter(Boolean);
    const idIndex = segments.findIndex((s) => /^\d+$/.test(s));
    if (idIndex === -1) return url;
    const id = segments[idIndex];
    // Unlisted videos carry a hex privacy hash as the segment after the id.
    const next = segments[idIndex + 1];
    const hash = next && /^[0-9a-f]+$/i.test(next) ? next : undefined;
    const base = `https://player.vimeo.com/video/${id}`;
    return hash ? `${base}?h=${hash}` : base;
  } catch {
    return url;
  }
}

const vimeo = createEmbedModule({
  nodeName: 'vimeo',
  placeholderName: 'vimeo_placeholder',
  keyName: 'vimeoPlaceholder',
  normalizeUrl: toVimeoEmbedUrl,
  block: {
    label: 'Add Vimeo video',
    icon: VimeoIcon,
    dataAttr: 'data-vimeo-placeholder',
    className: 'pm-vimeo',
  },
});

export const vimeoPlaceholderKey = vimeo.key;
export const vimeoPlaceholderPlugin = () => vimeo.plugin;
export const insertVimeoPlaceholder = vimeo.insertPlaceholder;
export const embedVimeo = vimeo.embed;
export const closeVimeoPopup = vimeo.close;
