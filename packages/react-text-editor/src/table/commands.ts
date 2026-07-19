import type { Node as ProseNode, NodeType } from 'prosemirror-model';
import { TextSelection, type Command, type EditorState } from 'prosemirror-state';
import {
  addColumn,
  addRow,
  CellSelection,
  goToNextCell,
  removeColumn,
  removeRow,
  TableMap,
  toggleHeader,
  type TableRect,
} from 'prosemirror-tables';
import type { EditorView } from 'prosemirror-view';

import { schema } from '../schema.js';
import {
  DEFAULT_TABLE_COLS,
  DEFAULT_TABLE_ROWS,
  FALLBACK_TABLE_COL_WIDTH,
  TABLE_CELL_MIN_WIDTH,
} from './spec.js';

function requireNode(name: string): NodeType {
  const type = schema.nodes[name];
  if (!type) {
    throw new Error(`tables require a \`${name}\` node in the schema`);
  }
  return type;
}

const tableType = requireNode('table');
const rowType = requireNode('table_row');
const cellType = requireNode('table_cell');
const paragraphType = requireNode('paragraph');

// Use the non-deprecated header logic so a header row and a header column can
// coexist (it leaves the shared corner cell alone); the default exports toggle
// only the corner when both are present.
const toggleHeaderRow = toggleHeader('row', { useDeprecatedLogic: false });
const toggleHeaderColumn = toggleHeader('column', {
  useDeprecatedLogic: false,
});

/** A table node of `rows` × `cols` empty cells, each `colWidth` px wide. */
function buildTable(rows: number, cols: number, colWidth: number): ProseNode {
  // Every cell carries an explicit `colwidth` so the table is pixel-defined from
  // the start (see `fillColWidth`).
  const cellAttrs = { colwidth: [colWidth] };
  const makeRow = () =>
    rowType.create(
      null,
      Array.from({ length: cols }, () => cellType.createAndFill(cellAttrs)!),
    );
  return tableType.create(null, Array.from({ length: rows }, makeRow));
}

/**
 * Even per-column width (px) for a `cols`-wide table that fills the editor's
 * content box. Setting an explicit width on every column up front means the
 * table is pixel-defined immediately, so the *first* column-resize drag behaves
 * like every later one — without it, prosemirror-tables starts with auto-sized
 * columns and the first drag jumps as it switches that column to a fixed width.
 * Falls back to a constant when the width can't be measured (before layout, or
 * in jsdom tests).
 */
function fillColWidth(view: EditorView, cols: number): number {
  const style = getComputedStyle(view.dom);
  const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  const content = view.dom.clientWidth - padX;
  if (!Number.isFinite(content) || content <= 0) return FALLBACK_TABLE_COL_WIDTH;
  // `floor` keeps the summed width ≤ content so the table never overflows into a
  // horizontal scrollbar; clamp to the resize minimum for very narrow editors.
  return Math.max(TABLE_CELL_MIN_WIDTH, Math.floor(content / cols));
}

/**
 * Slash-menu action: replace the `/` range with a fresh table and drop the
 * caret into its first cell so the user can start typing immediately. A
 * trailing paragraph is appended when the table would otherwise be the last
 * block, giving the caret somewhere to land when it exits below the table.
 */
export function insertTable(view: EditorView, range: { from: number; to: number }): void {
  const tr = view.state.tr.delete(range.from, range.to);
  const at = tr.selection.from;
  // `replaceSelectionWith` replaces the (usually empty) current block with the
  // table, matching how the divider/image items convert the current line.
  tr.replaceSelectionWith(
    buildTable(DEFAULT_TABLE_ROWS, DEFAULT_TABLE_COLS, fillColWidth(view, DEFAULT_TABLE_COLS)),
  );

  const after = tr.doc.resolve(tr.selection.to);
  if (!after.nodeAfter?.isTextblock) {
    tr.insert(after.pos, paragraphType.createAndFill()!);
  }

  // Find the table we just inserted and put the caret in its first cell.
  let tablePos = -1;
  tr.doc.nodesBetween(Math.max(0, at - 1), tr.doc.content.size, (node, pos) => {
    if (tablePos === -1 && node.type === tableType) tablePos = pos;
    return tablePos === -1;
  });
  if (tablePos >= 0) {
    tr.setSelection(TextSelection.near(tr.doc.resolve(tablePos + 1), 1));
  }
  view.dispatch(tr.scrollIntoView());
}

/** Build the {@link TableRect} for the whole table at `tablePos`, or `null`. */
function tableRectAt(state: EditorState, tablePos: number): TableRect | null {
  const table = state.doc.nodeAt(tablePos);
  if (!table || table.type !== tableType) return null;
  const map = TableMap.get(table);
  return {
    left: 0,
    top: 0,
    right: map.width,
    bottom: map.height,
    map,
    table,
    tableStart: tablePos + 1,
  };
}

/** Absolute document position of the cell at `(row, col)` in the table. */
function cellPos(rect: TableRect, row: number, col: number): number {
  return rect.tableStart + rect.map.positionAt(row, col, rect.table);
}

/** Insert an empty row at index `at` (0 = above the first row). */
export function insertRow(view: EditorView, tablePos: number, at: number): void {
  const rect = tableRectAt(view.state, tablePos);
  if (!rect) return;
  view.dispatch(addRow(view.state.tr, rect, at));
  view.focus();
}

/** Insert an empty column at index `at` (0 = left of the first column). */
export function insertColumn(view: EditorView, tablePos: number, at: number): void {
  const rect = tableRectAt(view.state, tablePos);
  if (!rect) return;
  view.dispatch(addColumn(view.state.tr, rect, at));
  view.focus();
}

/** Append a row at the bottom of the table. */
export function appendRow(view: EditorView, tablePos: number): void {
  const rect = tableRectAt(view.state, tablePos);
  if (!rect) return;
  insertRow(view, tablePos, rect.map.height);
}

/** Append a column at the right edge of the table. */
export function appendColumn(view: EditorView, tablePos: number): void {
  const rect = tableRectAt(view.state, tablePos);
  if (!rect) return;
  insertColumn(view, tablePos, rect.map.width);
}

/** Select every cell in row `row`, the grip-click gesture. */
export function selectRow(view: EditorView, tablePos: number, row: number): void {
  const rect = tableRectAt(view.state, tablePos);
  if (!rect) return;
  const $anchor = view.state.doc.resolve(cellPos(rect, row, 0));
  const $head = view.state.doc.resolve(cellPos(rect, row, rect.map.width - 1));
  view.dispatch(view.state.tr.setSelection(CellSelection.rowSelection($anchor, $head)));
}

/** Select every cell in column `col`. */
export function selectColumn(view: EditorView, tablePos: number, col: number): void {
  const rect = tableRectAt(view.state, tablePos);
  if (!rect) return;
  const $anchor = view.state.doc.resolve(cellPos(rect, 0, col));
  const $head = view.state.doc.resolve(cellPos(rect, rect.map.height - 1, col));
  view.dispatch(view.state.tr.setSelection(CellSelection.colSelection($anchor, $head)));
}

/**
 * Replace the table at `tablePos` with an empty paragraph when it's the only
 * child of its parent, so deleting the last row/column never leaves an invalid
 * (content-less) document; otherwise just cut the table out.
 */
function removeTable(view: EditorView, tablePos: number): void {
  const table = view.state.doc.nodeAt(tablePos);
  if (!table) return;
  const end = tablePos + table.nodeSize;
  const $pos = view.state.doc.resolve(tablePos);
  const tr =
    $pos.parent.childCount === 1
      ? view.state.tr.replaceWith(tablePos, end, paragraphType.createAndFill()!)
      : view.state.tr.delete(tablePos, end);
  view.dispatch(tr.scrollIntoView());
  view.focus();
}

/** Delete row `row`, or the whole table if it's the last remaining row. */
export function deleteRowAt(view: EditorView, tablePos: number, row: number): void {
  const rect = tableRectAt(view.state, tablePos);
  if (!rect) return;
  if (rect.map.height <= 1) {
    removeTable(view, tablePos);
    return;
  }
  const tr = view.state.tr;
  removeRow(tr, rect, row);
  view.dispatch(tr);
  view.focus();
}

/** Delete column `col`, or the whole table if it's the last remaining column. */
export function deleteColumnAt(view: EditorView, tablePos: number, col: number): void {
  const rect = tableRectAt(view.state, tablePos);
  if (!rect) return;
  if (rect.map.width <= 1) {
    removeTable(view, tablePos);
    return;
  }
  const tr = view.state.tr;
  removeColumn(tr, rect, col);
  view.dispatch(tr);
  view.focus();
}

/** Toggle whether the table's first row is a header row (a header toggle). */
export function toggleHeaderRowFor(view: EditorView, tablePos: number): void {
  selectRow(view, tablePos, 0);
  toggleHeaderRow(view.state, view.dispatch);
  view.focus();
}

/** Toggle whether the table's first column is a header column. */
export function toggleHeaderColumnFor(view: EditorView, tablePos: number): void {
  selectColumn(view, tablePos, 0);
  toggleHeaderColumn(view.state, view.dispatch);
  view.focus();
}

/** Whether the table's first row is currently a header row. */
export function isHeaderRow(state: EditorState, tablePos: number): boolean {
  const rect = tableRectAt(state, tablePos);
  if (!rect) return false;
  const first = rect.table.firstChild?.firstChild;
  return first?.type === schema.nodes.table_header;
}

/** Whether the table's first column is currently a header column. */
export function isHeaderColumn(state: EditorState, tablePos: number): boolean {
  const rect = tableRectAt(state, tablePos);
  if (!rect) return false;
  for (let row = 0; row < rect.map.height; row++) {
    const cell = rect.table.nodeAt(rect.map.positionAt(row, 0, rect.table));
    if (cell?.type !== schema.nodes.table_header) return false;
  }
  return true;
}

/**
 * `Tab` / `Shift-Tab` move to the next / previous cell while inside a table.
 * `goToNextCell` returns `false` elsewhere, so these fall through to the list
 * (and default) `Tab` handling outside tables.
 */
export function tableKeymap(): Record<string, Command> {
  return {
    Tab: goToNextCell(1),
    'Shift-Tab': goToNextCell(-1),
  };
}
