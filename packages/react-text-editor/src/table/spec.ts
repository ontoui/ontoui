import { tableNodes } from 'prosemirror-tables';

/**
 * Node specs for `table`, `table_row`, `table_cell`, and `table_header`, built
 * by prosemirror-tables. They're added to the editor schema (see `schema.ts`).
 *
 * - `tableGroup: "block"` lets a table sit anywhere a block can (the document
 *   body, inside a blockquote, …).
 * - `cellContent: "block+"` lets cells hold the same block content as the
 *   document — paragraphs, lists, headings, etc. — where a cell
 *   is a little document of its own rather than a single line of text.
 *
 * No extra `cellAttributes` for now; the colspan/rowspan/colwidth attributes
 * that prosemirror-tables manages internally are always present.
 */
export const tableSchemaNodes = tableNodes({
  tableGroup: 'block',
  cellContent: 'block+',
  cellAttributes: {},
});

/** Default size of a freshly inserted table (rows × columns). */
export const DEFAULT_TABLE_ROWS = 3;
export const DEFAULT_TABLE_COLS = 3;

/**
 * Minimum column width (px). Doubles as `columnResizing`'s `defaultCellMinWidth`
 * (see `plugin.ts`) and the floor for a new table's initial column widths.
 */
export const TABLE_CELL_MIN_WIDTH = 100;

/**
 * Per-column width (px) used when the editor's content width can't be measured
 * at insert time (e.g. before layout, or in jsdom tests). A laid-out editor
 * instead splits its content width evenly — see `insertTable`.
 */
export const FALLBACK_TABLE_COL_WIDTH = 120;

/**
 * Transaction meta flag marking the one-time pass that stamps explicit column
 * widths onto a width-less table (see `TableNodeView`). It's a normalization,
 * not a user edit, so the editor skips `onChange` for it (see `editor.tsx`).
 */
export const TABLE_NORMALIZE_META = 'tableNormalizeColwidths';
