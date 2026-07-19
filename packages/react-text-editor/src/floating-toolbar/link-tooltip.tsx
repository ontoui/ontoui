import { cx } from '../cx.js';
import styles from './link-tooltip.module.css';

export interface LinkTooltipProps {
  /** Viewport coordinates of the bottom-center of the hovered link. */
  position: { left: number; top: number };
  /** The link's URL, shown and made clickable. */
  href: string;
  /** Open the link editor for this link. */
  onEdit: () => void;
  /** Pointer entered the tooltip — keep it open. */
  onMouseEnter: () => void;
  /** Pointer left the tooltip — let it dismiss. */
  onMouseLeave: () => void;
}

/**
 * The hover card shown over a link: the URL (itself a new-tab link) plus an
 * **Edit** button that opens the link editor. Floats just below the link, and
 * keeps itself alive while the pointer is over it so the button is clickable.
 * Presentational — styled via a co-located CSS module (a dark bubble).
 */
export function LinkTooltip({
  position,
  href,
  onEdit,
  onMouseEnter,
  onMouseLeave,
}: LinkTooltipProps) {
  return (
    <div
      className={cx('pm-link-tooltip', styles.tooltip)}
      role="tooltip"
      style={{ left: position.left, top: position.top }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <a
        className={cx('pm-link-tooltip__url', styles.url)}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        title={href}
      >
        {href}
      </a>
      <button
        type="button"
        className={cx('pm-link-tooltip__edit', styles.editButton)}
        onClick={onEdit}
      >
        Edit
      </button>
    </div>
  );
}
