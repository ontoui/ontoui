import { useState, type FormEvent, type KeyboardEvent } from 'react';

import { cx } from '../cx.js';
import { usePopupPosition, type PopupAnchor } from '../popup-position.js';
import styles from './popup.module.css';

/** Per-provider labelling for the shared embed popup. */
export interface EmbedPopupConfig {
  /** `aria-label` for the dialog, e.g. "Add YouTube video". */
  dialogLabel: string;
  /** `aria-label` for the URL field, e.g. "YouTube URL". */
  inputLabel: string;
  /** Placeholder text for the URL field. */
  inputPlaceholder: string;
  /** Class hook for the popup card, e.g. "pm-youtube-popup". */
  className: string;
}

export interface EmbedPopupProps {
  /** Provider-specific labels/classes. */
  config: EmbedPopupConfig;
  /** The placeholder block the popup positions itself under (or above). */
  anchor: PopupAnchor;
  /** Embed the media at `url`, replacing the placeholder. */
  onEmbed: (url: string) => void;
  /** Dismiss the popup without changing the document. */
  onClose: () => void;
}

/**
 * The "Add …" popup for iframe-based providers (YouTube, Vimeo): a single URL
 * field for an embeddable link, with no source tabs — these providers have
 * exactly one way in (a link). A transparent backdrop closes it on an outside
 * click. Rendered into a portal, styled via a co-located CSS module.
 *
 * Kept separate from the video popup (which has Upload/Link tabs) on purpose:
 * the two are expected to grow apart.
 */
export function EmbedPopup({ config, anchor, onEmbed, onClose }: EmbedPopupProps) {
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
        className={cx(config.className, styles.card)}
        role="dialog"
        aria-label={config.dialogLabel}
        style={style}
        onKeyDown={onKeyDown}
      >
        <form className={styles.form} onSubmit={submit}>
          <input
            type="url"
            autoFocus
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder={config.inputPlaceholder}
            aria-label={config.inputLabel}
            className={styles.input}
          />
          <button type="submit" disabled={!trimmed} className={styles.embedButton}>
            Embed video
          </button>
        </form>
      </div>
    </>
  );
}
