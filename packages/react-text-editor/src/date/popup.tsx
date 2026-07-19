import { useEffect, useRef } from 'react';

import { cx } from '../cx.js';
import styles from './popup.module.css';

export interface DatePopupProps {
  /** Viewport coordinates for the popup's top-left corner. */
  position: { left: number; top: number };
  /** The chip's current value, as `YYYY-MM-DD`. */
  value: string;
  /** Commit a newly picked date (`YYYY-MM-DD`). */
  onSelect: (value: string) => void;
  /** Dismiss the popup without changing the chip. */
  onClose: () => void;
}

/**
 * The date-picker popup. It hosts Shopify's `<s-date-picker>` web component
 * (https://shopify.dev/docs/api/app-home/web-components/forms/date-picker) when
 * its runtime has registered it. Outside Shopify App Home — this library's own
 * playground and tests — that element is unknown, so we fall back to a native
 * `<input type="date">`. Both emit a `change` event whose `value` is a single
 * `YYYY-MM-DD` date, so the wiring is identical either way.
 *
 * The element is created imperatively (rather than as JSX) so the custom
 * element needs no ambient type declaration and we can pick the tag at runtime.
 */
export function DatePopup({ position, value, onSelect, onClose }: DatePopupProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  // Read the latest callback from the effect without re-running it each render.
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const useWebComponent = !!window.customElements?.get('s-date-picker');
    const picker = document.createElement(useWebComponent ? 's-date-picker' : 'input');

    if (useWebComponent) {
      picker.setAttribute('type', 'single');
      picker.setAttribute('name', 'date');
      if (value) picker.setAttribute('value', value);
    } else {
      const input = picker as HTMLInputElement;
      input.type = 'date';
      input.value = value;
      input.style.font = 'inherit';
      input.style.fontSize = '0.9rem';
    }

    const onChange = (event: Event) => {
      const next = (event.currentTarget as HTMLInputElement).value;
      if (next) onSelectRef.current(next);
    };
    picker.addEventListener('change', onChange);
    host.appendChild(picker);
    // Let keyboard users start interacting immediately.
    queueMicrotask(() => (picker as HTMLElement).focus?.());

    return () => {
      picker.removeEventListener('change', onChange);
      picker.remove();
    };
  }, [value]);

  return (
    <>
      <div className={styles.backdrop} onMouseDown={onClose} />
      <div
        className={cx('pm-date-popup', styles.card)}
        role="dialog"
        aria-label="Pick a date"
        style={{ left: position.left, top: position.top }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose();
        }}
      >
        <div ref={hostRef} />
      </div>
    </>
  );
}
