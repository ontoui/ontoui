import type { NodeSpec } from 'prosemirror-model';

/** Supported column counts for the slash-menu "N columns" items. */
export const COLUMN_COUNTS = [2, 3, 4] as const;

/**
 * A `columns` block: a horizontal row of side-by-side {@link columnSpec}
 * children, a column layout. It groups as `block`, so it can sit
 * anywhere a block can (the document body, a table cell, …), and holds one or
 * more `column` children — the slash-menu items insert 2, 3, or 4.
 *
 * `toDOM` emits `<div class="pm-columns">`; `parseDOM` reads it back from the
 * same class, so the layout round-trips through serialize / copy-paste. The
 * flex layout that places the columns side by side is host CSS (see the
 * playground's `style.css`), matching how tables and lists are styled.
 */
export const columnsSpec: NodeSpec = {
  group: 'block',
  content: 'column+',
  parseDOM: [{ tag: 'div.pm-columns' }],
  toDOM: () => ['div', { class: 'pm-columns' }, 0],
};

/**
 * A single `column` within a {@link columnsSpec} row. It holds the same block
 * content as the document body (`block+`) so a column is a little document of
 * its own — paragraphs, lists, headings, even nested tables.
 *
 * It has no `group`, so it can only appear inside a `columns` row, never as a
 * standalone block. `isolating` keeps editing gestures (backspace at the start,
 * select-all, drag) contained to one column instead of bleeding across the
 * boundary into its neighbor, the way table cells behave.
 */
export const columnSpec: NodeSpec = {
  content: 'block+',
  isolating: true,
  parseDOM: [{ tag: 'div.pm-column' }],
  toDOM: () => ['div', { class: 'pm-column' }, 0],
};
