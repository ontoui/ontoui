import { LoomIcon } from '../brand-icons.js';
import { createEmbedModule } from '../embed/plugin.js';

/**
 * Normalize a Loom URL to its embeddable `/embed/<id>` form. Accepts the share
 * shape (`loom.com/share/<id>`) and passes through embed URLs — or anything we
 * can't parse — unchanged.
 *
 * A bare `loom.com/share/<id>` link can't be framed directly, so converting it
 * here is what makes the single-field popup actually produce a working embed.
 */
export function toLoomEmbedUrl(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host !== 'loom.com') return url;
    const match = u.pathname.match(/^\/(?:share|embed)\/([^/?#]+)/);
    if (match) return `https://www.loom.com/embed/${match[1]}`;
    return url;
  } catch {
    return url;
  }
}

const loom = createEmbedModule({
  nodeName: 'loom',
  placeholderName: 'loom_placeholder',
  keyName: 'loomPlaceholder',
  normalizeUrl: toLoomEmbedUrl,
  block: {
    label: 'Add Loom video',
    icon: LoomIcon,
    dataAttr: 'data-loom-placeholder',
    className: 'pm-loom',
  },
});

export const loomPlaceholderKey = loom.key;
export const loomPlaceholderPlugin = () => loom.plugin;
export const insertLoomPlaceholder = loom.insertPlaceholder;
export const embedLoom = loom.embed;
export const closeLoomPopup = loom.close;
