import { useEffect, useRef, useState } from 'react';

import { cx } from '../cx.js';
import { ColorMenu } from './color-menu.js';
import type { ToolbarItem } from './items.js';
import styles from './toolbar.module.css';

export interface FloatingToolbarProps {
  items: ToolbarItem[];
  /** Active state keyed by item name. */
  active: Record<string, boolean>;
  /** Viewport coordinates of the top-center of the selection. */
  position: { left: number; top: number };
  onToggle: (item: ToolbarItem) => void;
  /** Whether the selection currently carries a link. */
  linkActive: boolean;
  /** Open the link popup to add or edit the selection's link. */
  onEditLink: () => void;
  /** The selection's current foreground color, or `null`. */
  textColor: string | null;
  /** The selection's current background highlight, or `null`. */
  backgroundColor: string | null;
  /** Apply a foreground color (`null` clears it). */
  onApplyTextColor: (color: string | null) => void;
  /** Apply a background highlight (`null` clears it). */
  onApplyBackgroundColor: (color: string | null) => void;
}

/**
 * Presentational bubble toolbar. Floats centered above the selection; styled
 * via a co-located CSS module, with `pm-toolbar*` class names kept alongside as
 * stable theming hooks.
 */
export function FloatingToolbar({
  items,
  active,
  position,
  onToggle,
  linkActive,
  onEditLink,
  textColor,
  backgroundColor,
  onApplyTextColor,
  onApplyBackgroundColor,
}: FloatingToolbarProps) {
  const [colorOpen, setColorOpen] = useState(false);
  const colorRef = useRef<HTMLDivElement>(null);

  // Close the color menu on an outside click or Escape. Clicks on the toolbar's
  // own buttons preserve the selection (the toolbar swallows mousedown), so
  // those just close the menu without losing the highlighted text.
  useEffect(() => {
    if (!colorOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!colorRef.current?.contains(event.target as Node)) setColorOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setColorOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [colorOpen]);

  return (
    <div
      className={cx('pm-toolbar', styles.toolbar)}
      role="toolbar"
      aria-label="Text formatting"
      style={{ left: position.left, top: position.top }}
      // Keep the editor selection intact while clicking the toolbar.
      onMouseDown={(event) => event.preventDefault()}
    >
      {items.map((item) => {
        const isActive = active[item.name] ?? false;
        return (
          <button
            key={item.name}
            type="button"
            aria-label={item.name}
            aria-pressed={isActive}
            title={`${item.name} (${item.shortcut})`}
            className={cx(
              'pm-toolbar__button',
              styles.button,
              isActive && 'pm-toolbar__button--active',
              isActive && styles.active,
            )}
            onClick={() => onToggle(item)}
          >
            <span className={labelClass[item.name]}>{item.label}</span>
          </button>
        );
      })}

      <button
        type="button"
        aria-label="Link"
        aria-pressed={linkActive}
        title="Link"
        className={cx(
          'pm-toolbar__button',
          styles.button,
          linkActive && 'pm-toolbar__button--active',
          linkActive && styles.active,
        )}
        onClick={onEditLink}
      >
        <LinkIcon />
      </button>

      <span aria-hidden className={cx('pm-toolbar__divider', styles.divider)} />

      <div ref={colorRef} className={styles.colorWrap}>
        <button
          type="button"
          aria-label="Text color"
          aria-haspopup="menu"
          aria-expanded={colorOpen}
          title="Text color"
          className={cx(
            'pm-toolbar__button pm-toolbar__color',
            styles.button,
            styles.colorButton,
            colorOpen && 'pm-toolbar__button--active',
            colorOpen && styles.active,
          )}
          onClick={() => setColorOpen((open) => !open)}
        >
          <span
            aria-hidden
            className={styles.colorPreview}
            style={{
              color: textColor ?? 'inherit',
              background: backgroundColor ?? 'transparent',
            }}
          >
            A
          </span>
        </button>
        {colorOpen && (
          <ColorMenu
            textColor={textColor}
            backgroundColor={backgroundColor}
            onPick={(kind, color) => {
              if (kind === 'text') onApplyTextColor(color);
              else onApplyBackgroundColor(color);
              setColorOpen(false);
            }}
          />
        )}
      </div>
    </div>
  );
}

/** Feather-style chain-link glyph for the Link button. */
function LinkIcon() {
  return (
    <svg
      aria-hidden
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

/** Per-mark text styling for a button's label, keyed by item name. */
const labelClass: Record<string, string | undefined> = {
  Bold: styles.labelBold,
  Italic: styles.labelItalic,
  Underline: styles.labelUnderline,
  Strikethrough: styles.labelStrike,
};
