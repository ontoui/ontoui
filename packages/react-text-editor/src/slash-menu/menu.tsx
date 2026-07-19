import { Fragment } from 'react';

import { cx } from '../cx.js';
import { usePopupPosition, type PopupAnchor } from '../popup-position.js';
import type { SlashItem } from './items.js';
import styles from './menu.module.css';

export interface SlashMenuProps {
  items: SlashItem[];
  activeIndex: number;
  /** The caret line the menu positions itself under (or above). */
  anchor: PopupAnchor;
  onHover: (index: number) => void;
  onSelect: (index: number) => void;
}

/**
 * Presentational slash menu. Styled via a co-located CSS module, with the
 * `pm-slash-*` class names kept alongside as stable theming hooks.
 */
export function SlashMenu({ items, activeIndex, anchor, onHover, onSelect }: SlashMenuProps) {
  const { ref, style } = usePopupPosition(anchor);
  return (
    <div
      ref={ref}
      className={cx('pm-slash-menu', styles.menu)}
      role="listbox"
      style={style}
      // Keep the editor selection intact while clicking the menu.
      onMouseDown={(event) => event.preventDefault()}
    >
      {items.map((item, i) => {
        const active = i === activeIndex;
        // Open a new section whenever the group changes from the item above.
        const startsGroup = i === 0 || item.group !== items[i - 1]?.group;
        const Icon = item.icon;
        return (
          <Fragment key={item.title}>
            {startsGroup && (
              <div className={cx('pm-slash-group', styles.group)} role="presentation">
                {item.group}
              </div>
            )}
            <button
              type="button"
              role="option"
              aria-selected={active}
              className={cx(
                'pm-slash-item',
                styles.item,
                active && 'pm-slash-item--active',
                active && styles.active,
              )}
              onMouseEnter={() => onHover(i)}
              onClick={() => onSelect(i)}
            >
              <Icon className={cx('pm-slash-item-icon', styles.icon)} size={18} aria-hidden />
              <span className={styles.text}>
                <span className={styles.title}>{item.title}</span>
                <span className={styles.description}>{item.description}</span>
              </span>
            </button>
          </Fragment>
        );
      })}
    </div>
  );
}
