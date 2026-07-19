import type { NodeSpec } from 'prosemirror-model';

/** Local-time `YYYY-MM-DD` for today, the chip's default value. */
export function todayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Human label for an `YYYY-MM-DD` value, e.g. `Jun 24, 2026`. The parts are fed
 * to `Date` as local components (rather than `new Date(iso)`, which parses as
 * UTC and can render the previous day west of Greenwich). Falls back to the raw
 * string for anything that doesn't parse.
 */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * An inline `date` chip carrying a single `YYYY-MM-DD` value. It's an atom — a
 * selectable, non-editable inline island — rendered by a node view as a chip
 * that opens a date-picker popup on click (see `./chip.tsx`, `./plugin.ts`).
 *
 * `toDOM` emits `<span data-date="…">Jun 24, 2026</span>` so the value survives
 * serialization and copy/paste; `parseDOM` reads the value back from
 * `data-date`.
 */
export const dateSpec: NodeSpec = {
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,
  attrs: { value: { default: '' } },
  parseDOM: [
    {
      tag: 'span[data-date]',
      getAttrs: (dom) => ({
        value: (dom as HTMLElement).getAttribute('data-date') ?? '',
      }),
    },
  ],
  toDOM: (node) => {
    const value = node.attrs.value as string;
    return ['span', { 'data-date': value, class: 'pm-date-chip' }, formatDate(value)];
  },
};
