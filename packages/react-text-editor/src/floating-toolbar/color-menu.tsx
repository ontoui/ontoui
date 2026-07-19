import { type ReactNode } from 'react';

import { cx } from '../cx.js';
import styles from './color-menu.module.css';
import { BACKGROUND_COLORS, sameColor, TEXT_COLORS } from './colors.js';

export interface ColorMenuProps {
  /** The selection's current foreground color, or `null`. */
  textColor: string | null;
  /** The selection's current background highlight, or `null`. */
  backgroundColor: string | null;
  /** Apply a choice. A `null` color clears that kind. */
  onPick: (kind: 'text' | 'background', color: string | null) => void;
}

/**
 * The color dropdown: a **Color** section of foreground swatches
 * over a **Background** section of highlight swatches, the active one ticked.
 * Presentational — styled via a co-located CSS module, reporting picks up via
 * {@link ColorMenuProps.onPick}.
 */
export function ColorMenu({ textColor, backgroundColor, onPick }: ColorMenuProps) {
  return (
    <div className={cx('pm-color-menu', styles.menu)} role="menu" aria-label="Text color">
      <div className={cx('pm-color-menu__heading', styles.heading)} role="presentation">
        Color
      </div>
      {TEXT_COLORS.map((option) => (
        <ColorRow
          key={option.name}
          label={option.value ? option.name : 'Default'}
          active={sameColor(option.value, textColor)}
          swatch={
            <span
              aria-hidden
              className={styles.swatch}
              style={{ color: option.value ?? 'inherit' }}
            >
              A
            </span>
          }
          onPick={() => onPick('text', option.value)}
        />
      ))}
      <div className={cx('pm-color-menu__heading', styles.heading)} role="presentation">
        Background
      </div>
      {BACKGROUND_COLORS.map((option) => (
        <ColorRow
          key={option.name}
          label={option.value ? `${option.name} background` : 'Default background'}
          active={sameColor(option.value, backgroundColor)}
          swatch={
            <span
              aria-hidden
              className={styles.swatch}
              style={{ background: option.value ?? 'transparent' }}
            >
              A
            </span>
          }
          onPick={() => onPick('background', option.value)}
        />
      ))}
    </div>
  );
}

function ColorRow({
  label,
  active,
  swatch,
  onPick,
}: {
  label: string;
  active: boolean;
  swatch: ReactNode;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-label={label}
      aria-checked={active}
      title={label}
      className={cx('pm-color-menu__row', styles.row, active && 'pm-color-menu__row--active')}
      onClick={onPick}
    >
      {swatch}
      <span className={styles.rowLabel}>{label}</span>
      {active && (
        <span aria-hidden className={styles.check}>
          ✓
        </span>
      )}
    </button>
  );
}
