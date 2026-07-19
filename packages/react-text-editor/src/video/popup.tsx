import { useState, type FormEvent, type KeyboardEvent } from 'react';

import { cx } from '../cx.js';
import { usePopupPosition, type PopupAnchor } from '../popup-position.js';
import styles from './popup.module.css';

export interface VideoPopupProps {
  /** The placeholder block the popup positions itself under (or above). */
  anchor: PopupAnchor;
  /** Embed the video at `url`, replacing the placeholder. */
  onEmbed: (url: string) => void;
  /** Dismiss the popup without changing the document. */
  onClose: () => void;
}

/**
 * The "Add video" popup: an **Upload** tab (disabled for now) and a **Link** tab
 * with a URL field. A transparent backdrop closes it on an outside click.
 * Rendered into a portal, styled via a co-located CSS module.
 *
 * Deliberately kept separate from the image popup: the two are expected to grow
 * apart, so they don't share code.
 */
export function VideoPopup({ anchor, onEmbed, onClose }: VideoPopupProps) {
  const [tab, setTab] = useState<'upload' | 'link'>('link');
  const [url, setUrl] = useState('');
  const trimmed = url.trim();
  const { ref, style } = usePopupPosition(anchor);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (trimmed) onEmbed(trimmed);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose();
  };

  return (
    <>
      <div className={styles.backdrop} onMouseDown={onClose} />
      <div
        ref={ref}
        className={cx('pm-video-popup', styles.card)}
        role="dialog"
        aria-label="Add video"
        style={style}
        onKeyDown={onKeyDown}
      >
        <div role="tablist" aria-label="Video source" className={styles.tabs}>
          <button
            type="button"
            role="tab"
            aria-selected={false}
            disabled
            title="Uploads aren't available yet"
            className={styles.tab}
          >
            Upload
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'link'}
            onClick={() => setTab('link')}
            className={cx(styles.tab, tab === 'link' && styles.active)}
          >
            Link
          </button>
        </div>

        {tab === 'link' && (
          <form className={styles.form} onSubmit={submit}>
            <input
              type="url"
              autoFocus
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="Paste the video link…"
              aria-label="Video URL"
              className={styles.input}
            />
            <button type="submit" disabled={!trimmed} className={styles.embedButton}>
              Embed video
            </button>
          </form>
        )}
      </div>
    </>
  );
}
