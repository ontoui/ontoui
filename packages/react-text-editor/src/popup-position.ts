import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

/** Anchor rectangle (viewport coordinates) a popup positions itself against. */
export interface PopupAnchor {
  /** Left edge of the anchor. */
  left: number;
  /** Top edge of the anchor. */
  top: number;
  /** Bottom edge of the anchor. */
  bottom: number;
}

/** Gap between the anchor and the popup, in px. */
const GAP = 6;
/** Minimum distance the popup keeps from the viewport edges, in px. */
const MARGIN = 8;

/**
 * Position a `position: fixed` popup just below `anchor`, flipping it above when
 * there isn't room below, and shifting it horizontally to stay on screen — so a
 * popup near a viewport edge is always fully visible. Attach the returned `ref`
 * to the popup element and spread `style` onto it.
 *
 * The popup is measured in a layout effect (after it mounts, before paint), so
 * the flip uses its real size; it's hidden for that first measuring pass to
 * avoid a flash at the unadjusted spot, then re-measured whenever the anchor
 * moves (scroll, resize, reopen).
 */
export function usePopupPosition(anchor: PopupAnchor) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Vertical: prefer below the anchor. Flip above when it won't fit below but
    // will above; if it fits neither, keep the side with more room, then clamp.
    const belowTop = anchor.bottom + GAP;
    const aboveTop = anchor.top - GAP - h;
    let top: number;
    if (belowTop + h <= vh - MARGIN) top = belowTop;
    else if (aboveTop >= MARGIN) top = aboveTop;
    else top = vh - anchor.bottom >= anchor.top ? belowTop : aboveTop;
    top = Math.max(MARGIN, Math.min(top, vh - MARGIN - h));

    // Horizontal: prefer the anchor's left edge; shift left to fit, then clamp.
    let left = anchor.left;
    if (left + w > vw - MARGIN) left = vw - MARGIN - w;
    left = Math.max(MARGIN, left);

    setPos({ left, top });
  }, [anchor.left, anchor.top, anchor.bottom]);

  const style: CSSProperties = pos
    ? { position: 'fixed', left: pos.left, top: pos.top }
    : // Hidden until the first measurement lands, so it never flashes unadjusted.
      { position: 'fixed', left: anchor.left, top: anchor.bottom + GAP, visibility: 'hidden' };

  return { ref, style };
}
