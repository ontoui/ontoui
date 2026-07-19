import type { Node as ProseNode } from 'prosemirror-model';
import { TableMap, updateColumnsOnResize } from 'prosemirror-tables';
import type { EditorView, NodeView, ViewMutationRecord } from 'prosemirror-view';
import { createRoot, type Root } from 'react-dom/client';

import {
  appendColumn,
  appendRow,
  deleteColumnAt,
  deleteRowAt,
  insertColumn,
  insertRow,
  isHeaderColumn,
  isHeaderRow,
  selectColumn,
  selectRow,
  toggleHeaderColumnFor,
  toggleHeaderRowFor,
} from './commands.js';
import { TableOverlay, type TableGeometry } from './overlay.js';
import { TABLE_CELL_MIN_WIDTH, TABLE_NORMALIZE_META } from './spec.js';

/** Matches `columnResizing({ defaultCellMinWidth })`; see `plugin.ts`. */
const DEFAULT_CELL_MIN_WIDTH = TABLE_CELL_MIN_WIDTH;

/**
 * Node view for `table`. It reproduces the DOM shape prosemirror-tables expects
 * — `div.tableWrapper > table > colgroup + tbody` — so column resizing keeps
 * working, then layers a React {@link TableOverlay} of controls on
 * top. (We pass `View: null` to `columnResizing` so this view owns the table.)
 */
export class TableNodeView implements NodeView {
  readonly dom: HTMLElement;
  readonly contentDOM: HTMLElement;
  private readonly table: HTMLTableElement;
  private readonly colgroup: HTMLTableColElement;
  private readonly overlay: HTMLElement;
  private readonly root: Root;
  private readonly resizeObserver: ResizeObserver | null;
  private node: ProseNode;
  private hovered = false;
  private frame = 0;
  /** Set once the table's columns carry explicit widths (see `ensureColWidths`). */
  private colWidthsAssigned = false;

  constructor(
    node: ProseNode,
    private readonly view: EditorView,
    private readonly getPos: () => number | undefined,
  ) {
    this.node = node;

    this.dom = document.createElement('div');
    this.dom.className = 'pm-table';
    this.dom.style.position = 'relative';

    const wrapper = this.dom.appendChild(document.createElement('div'));
    wrapper.className = 'tableWrapper';

    this.table = wrapper.appendChild(document.createElement('table'));
    this.table.style.setProperty('--default-cell-min-width', `${DEFAULT_CELL_MIN_WIDTH}px`);
    this.colgroup = this.table.appendChild(document.createElement('colgroup'));
    updateColumnsOnResize(node, this.colgroup, this.table, DEFAULT_CELL_MIN_WIDTH);
    this.contentDOM = this.table.appendChild(document.createElement('tbody'));

    this.overlay = this.dom.appendChild(document.createElement('div'));
    // Not part of the document; keep ProseMirror from treating it as editable.
    this.overlay.contentEditable = 'false';
    this.root = createRoot(this.overlay);

    // Controls are revealed on hover; track it on the wrapper.
    this.dom.addEventListener('mouseenter', this.onEnter);
    this.dom.addEventListener('mouseleave', this.onLeave);

    // Recompute geometry whenever the table is resized (column drag, reflow).
    this.resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => this.scheduleDraw()) : null;
    this.resizeObserver?.observe(this.table);

    this.scheduleDraw();
  }

  update(node: ProseNode): boolean {
    if (node.type !== this.node.type) return false;
    this.node = node;
    updateColumnsOnResize(node, this.colgroup, this.table, DEFAULT_CELL_MIN_WIDTH);
    this.scheduleDraw();
    return true;
  }

  // Let ProseMirror own events inside cells; React owns the overlay's.
  stopEvent(event: Event): boolean {
    return this.overlay.contains(event.target as Node);
  }

  ignoreMutation(record: ViewMutationRecord): boolean {
    if (this.overlay.contains(record.target)) return true;
    // Column widths live as attributes on the table / colgroup `<col>`s.
    return (
      record.type === 'attributes' &&
      (record.target === this.table || this.colgroup.contains(record.target))
    );
  }

  destroy(): void {
    this.dom.removeEventListener('mouseenter', this.onEnter);
    this.dom.removeEventListener('mouseleave', this.onLeave);
    this.resizeObserver?.disconnect();
    cancelAnimationFrame(this.frame);
    // React forbids unmounting synchronously mid-commit; defer a microtask.
    const root = this.root;
    queueMicrotask(() => root.unmount());
  }

  private onEnter = () => {
    this.hovered = true;
    this.scheduleDraw();
  };

  private onLeave = () => {
    this.hovered = false;
    this.scheduleDraw();
  };

  /** Coalesce redraws to once per frame (geometry needs settled layout). */
  private scheduleDraw(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.draw());
  }

  /** Measure row/column boxes relative to the node view's origin. */
  private measure(): TableGeometry | null {
    const rows = Array.from(this.contentDOM.children) as HTMLElement[];
    if (rows.length === 0) return null;
    const base = this.dom.getBoundingClientRect();
    const table = this.table.getBoundingClientRect();

    const rowGeom = rows.map((tr) => {
      const r = tr.getBoundingClientRect();
      return { top: r.top - base.top, height: r.height };
    });
    const cellGeom = (Array.from(rows[0]!.children) as HTMLElement[]).map((td) => {
      const r = td.getBoundingClientRect();
      return { left: r.left - base.left, width: r.width };
    });

    return {
      width: table.width,
      height: table.height,
      top: table.top - base.top,
      left: table.left - base.left,
      rows: rowGeom,
      cols: cellGeom,
    };
  }

  /**
   * Give a width-less table (loaded from HTML, pasted, or legacy content) an
   * explicit `colwidth` on every cell, measured from the rendered columns so its
   * size doesn't change. Without this the table stays in prosemirror-tables'
   * flexible mode, where dragging one column border redistributes the others —
   * the first-resize jump. Runs once, off the undo history, and flagged so the
   * editor skips `onChange` for it; only simple tables (no merged cells) qualify.
   *
   * @returns whether it dispatched (so the caller can skip this stale draw).
   */
  private ensureColWidths(): boolean {
    if (this.colWidthsAssigned || !this.view.editable) return false;
    const node = this.node;

    let simple = true;
    let missing = false;
    node.forEach((row) =>
      row.forEach((cell) => {
        if (cell.attrs.colspan !== 1 || cell.attrs.rowspan !== 1) simple = false;
        if (!cell.attrs.colwidth) missing = true;
      }),
    );
    // Nothing to do (already fixed-width) or can't safely map widths onto spans.
    if (!simple || !missing) {
      this.colWidthsAssigned = true;
      return false;
    }

    const firstRow = this.contentDOM.firstElementChild;
    if (!firstRow) return false;
    const widths = (Array.from(firstRow.children) as HTMLElement[]).map((cell) =>
      Math.round(cell.getBoundingClientRect().width),
    );
    // Not laid out yet (before first paint, or jsdom): retry on a later draw.
    if (widths.some((w) => !w)) return false;

    const pos = this.getPos();
    if (pos == null) return false;
    const map = TableMap.get(node);
    if (map.width !== widths.length) return false;

    const tr = this.view.state.tr;
    const start = pos + 1;
    for (let col = 0; col < map.width; col++) {
      const width = widths[col];
      if (width == null) continue;
      for (let row = 0; row < map.height; row++) {
        const cellPos = map.map[row * map.width + col];
        if (cellPos == null) continue;
        const cell = node.nodeAt(cellPos);
        if (!cell) continue;
        tr.setNodeMarkup(start + cellPos, null, { ...cell.attrs, colwidth: [width] });
      }
    }
    this.colWidthsAssigned = true;
    if (!tr.docChanged) return false;
    tr.setMeta('addToHistory', false);
    tr.setMeta(TABLE_NORMALIZE_META, true);
    this.view.dispatch(tr);
    return true;
  }

  private draw(): void {
    // Dispatched a normalization? A fresh draw is already scheduled; skip this
    // one so we don't render against soon-to-change geometry.
    if (this.ensureColWidths()) return;

    const tablePos = () => this.getPos();
    const withPos = (fn: (pos: number) => void) => () => {
      const pos = tablePos();
      if (pos != null) fn(pos);
    };
    const withIndex = (fn: (pos: number, index: number) => void) => (index: number) => {
      const pos = tablePos();
      if (pos != null) fn(pos, index);
    };

    this.root.render(
      <TableOverlay
        geometry={this.measure()}
        hovered={this.hovered}
        actions={{
          selectRow: withIndex((pos, i) => selectRow(this.view, pos, i)),
          selectColumn: withIndex((pos, i) => selectColumn(this.view, pos, i)),
          insertRow: withIndex((pos, at) => insertRow(this.view, pos, at)),
          insertColumn: withIndex((pos, at) => insertColumn(this.view, pos, at)),
          deleteRow: withIndex((pos, i) => deleteRowAt(this.view, pos, i)),
          deleteColumn: withIndex((pos, i) => deleteColumnAt(this.view, pos, i)),
          appendRow: withPos((pos) => appendRow(this.view, pos)),
          appendColumn: withPos((pos) => appendColumn(this.view, pos)),
          toggleHeaderRow: withPos((pos) => toggleHeaderRowFor(this.view, pos)),
          toggleHeaderColumn: withPos((pos) => toggleHeaderColumnFor(this.view, pos)),
          isHeaderRow: () => {
            const pos = tablePos();
            return pos != null && isHeaderRow(this.view.state, pos);
          },
          isHeaderColumn: () => {
            const pos = tablePos();
            return pos != null && isHeaderColumn(this.view.state, pos);
          },
        }}
      />,
    );
  }
}
