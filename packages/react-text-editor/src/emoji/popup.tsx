import data from '@emoji-mart/data';
import Picker from '@emoji-mart/react';

import { cx } from '../cx.js';
import styles from './popup.module.css';

export interface EmojiPopupProps {
  /** Viewport coordinates for the popup's top-left corner. */
  position: { left: number; top: number };
  /** Commit a chosen emoji (its native character, e.g. `😀`). */
  onSelect: (emoji: string) => void;
  /** Dismiss the popup without inserting. */
  onClose: () => void;
}

/**
 * The emoji-picker popup. It hosts emoji-mart's `<Picker>`
 * (https://github.com/missive/emoji-mart) with the emoji database bundled in,
 * so it needs no network round-trip and no CSS import — the picker styles
 * itself inside a shadow root. Selecting an emoji passes its native character
 * up to be inserted inline; clicking the backdrop or pressing Escape closes the
 * popup without inserting.
 */
export function EmojiPopup({ position, onSelect, onClose }: EmojiPopupProps) {
  return (
    <>
      <div className={styles.backdrop} onMouseDown={onClose} />
      <div
        className={cx('pm-emoji-popup', styles.card)}
        role="dialog"
        aria-label="Pick an emoji"
        style={{ left: position.left, top: position.top }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose();
        }}
      >
        <Picker
          data={data}
          autoFocus
          previewPosition="none"
          skinTonePosition="none"
          onEmojiSelect={(emoji: { native: string }) => onSelect(emoji.native)}
        />
      </div>
    </>
  );
}
