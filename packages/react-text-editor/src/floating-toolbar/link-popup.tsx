import { useState, type FormEvent, type KeyboardEvent } from 'react';

import { cx } from '../cx.js';
import styles from './link-popup.module.css';

export interface LinkPopupProps {
  /** Viewport coordinates the popup is centered under. */
  position: { left: number; top: number };
  /** The link currently on the selection, or `null` for a new link. */
  href: string | null;
  /** Apply `url` as the link over the selection; an empty `url` clears it. */
  onApply: (url: string | null) => void;
  /** Dismiss the popup without changing the document. */
  onClose: () => void;
}

/**
 * The "Link" popup the floating toolbar's link button opens: a single URL field
 * with **Apply**, plus **Remove** when the selection already carries a link. A
 * transparent backdrop closes it on an outside click; `Escape` closes it too.
 *
 * It lives in its own portal rather than inside the toolbar because the toolbar
 * swallows `mousedown` to preserve the selection, which would stop the field
 * from taking focus.
 */
export function LinkPopup({ position, href, onApply, onClose }: LinkPopupProps) {
  const [url, setUrl] = useState(href ?? '');
  const trimmed = url.trim();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onApply(trimmed || null);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose();
  };

  return (
    <>
      <div className={styles.backdrop} onMouseDown={onClose} />
      <div
        className={cx('pm-link-popup', styles.card)}
        role="dialog"
        aria-label={href ? 'Edit link' : 'Add link'}
        style={{ left: position.left, top: position.top }}
        onKeyDown={onKeyDown}
      >
        <form className={styles.form} onSubmit={submit}>
          <input
            // `text`, not `url`, so a bare domain / relative path / `#anchor` /
            // `mailto:` link is accepted — native `url` validation would force a
            // protocol.
            type="text"
            autoFocus
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="Paste or type a link…"
            aria-label="Link URL"
            className={styles.input}
          />
          <button type="submit" disabled={!trimmed} className={styles.applyButton}>
            Apply
          </button>
          {href && (
            <button type="button" onClick={() => onApply(null)} className={styles.removeButton}>
              Remove
            </button>
          )}
        </form>
      </div>
    </>
  );
}
