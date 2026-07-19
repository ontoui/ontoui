import { YouTubeIcon } from '../brand-icons.js';
import { createEmbedModule } from '../embed/plugin.js';

/**
 * Normalize a YouTube URL to its embeddable `/embed/<id>` form. Accepts the
 * common share/watch shapes (`watch?v=`, `youtu.be/`, `shorts/`) and passes
 * through anything already in embed form — or that we can't parse — unchanged.
 *
 * A bare `watch?v=` or `youtu.be` link can't be framed (YouTube blocks it with
 * `X-Frame-Options`), so converting it here is what makes the single-field
 * popup actually produce a working embed.
 */
export function toYouTubeEmbedUrl(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = u.pathname.slice(1).split('/')[0];
      return id ? `https://www.youtube.com/embed/${id}` : url;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') {
        const id = u.searchParams.get('v');
        return id ? `https://www.youtube.com/embed/${id}` : url;
      }
      const match = u.pathname.match(/^\/(?:embed|shorts)\/([^/?#]+)/);
      if (match) return `https://www.youtube.com/embed/${match[1]}`;
    }
    return url;
  } catch {
    return url;
  }
}

const youtube = createEmbedModule({
  nodeName: 'youtube',
  placeholderName: 'youtube_placeholder',
  keyName: 'youtubePlaceholder',
  normalizeUrl: toYouTubeEmbedUrl,
  block: {
    label: 'Add YouTube video',
    icon: YouTubeIcon,
    dataAttr: 'data-youtube-placeholder',
    className: 'pm-youtube',
  },
});

export const youtubePlaceholderKey = youtube.key;
export const youtubePlaceholderPlugin = () => youtube.plugin;
export const insertYouTubePlaceholder = youtube.insertPlaceholder;
export const embedYouTube = youtube.embed;
export const closeYouTubePopup = youtube.close;
