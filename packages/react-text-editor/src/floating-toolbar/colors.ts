/** One entry in the color menu. */
export interface ColorOption {
  /** Display name, e.g. `"Red"`. */
  name: string;
  /**
   * The CSS color applied to the mark and serialized into the HTML, or `null`
   * for the "Default" entry, which clears the mark instead of adding one.
   */
  value: string | null;
}

/**
 * Inline text colors (light theme), in menu order. The leading
 * "Default" entry removes any color rather than applying one.
 */
export const TEXT_COLORS: ColorOption[] = [
  { name: 'Default', value: null },
  { name: 'Gray', value: 'rgb(120, 119, 116)' },
  { name: 'Brown', value: 'rgb(159, 107, 83)' },
  { name: 'Orange', value: 'rgb(217, 115, 13)' },
  { name: 'Yellow', value: 'rgb(203, 145, 47)' },
  { name: 'Green', value: 'rgb(68, 131, 97)' },
  { name: 'Blue', value: 'rgb(51, 126, 169)' },
  { name: 'Purple', value: 'rgb(144, 101, 176)' },
  { name: 'Pink', value: 'rgb(193, 76, 138)' },
  { name: 'Red', value: 'rgb(212, 76, 71)' },
];

/** Inline background highlights (light theme), in menu order. */
export const BACKGROUND_COLORS: ColorOption[] = [
  { name: 'Default', value: null },
  { name: 'Gray', value: 'rgb(241, 241, 239)' },
  { name: 'Brown', value: 'rgb(244, 238, 238)' },
  { name: 'Orange', value: 'rgb(250, 235, 221)' },
  { name: 'Yellow', value: 'rgb(251, 243, 219)' },
  { name: 'Green', value: 'rgb(237, 243, 236)' },
  { name: 'Blue', value: 'rgb(231, 243, 248)' },
  { name: 'Purple', value: 'rgb(244, 240, 247)' },
  { name: 'Pink', value: 'rgb(249, 238, 243)' },
  { name: 'Red', value: 'rgb(253, 235, 236)' },
];

/** Loose CSS-color comparison (whitespace/case-insensitive). */
export function sameColor(a: string | null, b: string | null): boolean {
  return (
    (a ?? '').replace(/\s+/g, '').toLowerCase() === (b ?? '').replace(/\s+/g, '').toLowerCase()
  );
}
