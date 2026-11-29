import * as React from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
} from '@tanstack/react-table';
import type {
  Cell,
  ColumnDef,
  ColumnOrderState,
  ColumnResizeMode,
  ColumnSizingState,
  ExpandedState,
  Header,
  OnChangeFn,
  Row,
  RowSelectionState,
  SortDirection,
  SortingState,
  Table,
} from '@tanstack/react-table';
import { Checkbox } from '../Checkbox';
import { CellEditor, editorMeta, isPrintableKey } from './CellEditor';
import type {
  DataGridCellChange,
  DataGridCellPosition,
  DataGridEditAfter,
  DataGridEditResult,
} from './CellEditor';
import styles from './DataGrid.module.css';

function cx(...values: (string | false | undefined)[]): string {
  return values.filter(Boolean).join(' ');
}

/** The selection column holds a checkbox and its padding, and is not resized along with the rest. */
const SELECT_COLUMN_WIDTH = 44;

/** The gutter the row grips sit in, which is likewise left out of the column widths. */
const ROW_HANDLE_COLUMN_WIDTH = 24;

/** The gutter the expand toggles sit in, which is likewise left out of the column widths. */
const EXPAND_COLUMN_WIDTH = 36;

/** Why the row grips go quiet while a sort is on. */
const SORTED_ROWS_HINT = 'Clear the sort to move rows';

/** How far one arrow key nudges a column edge, and how far one with shift held does. */
const RESIZE_STEP = 10;
const RESIZE_STEP_LARGE = 50;

/**
 * What a click has to land outside of for the cell itself to take the focus. The cell is on the
 * list through its own `tabindex`, so a click on plain text finds the cell and a click on a
 * control inside it finds the control.
 */
const EDITABLE_CELL_FOCUS_STEALERS = 'a, button, input, select, textarea, [tabindex]';

/** What `aria-sort` calls the direction a column is currently sorted in. */
function ariaSort(direction: SortDirection | false): 'ascending' | 'descending' | 'none' {
  if (direction === 'asc') return 'ascending';
  if (direction === 'desc') return 'descending';
  return 'none';
}

/**
 * One arrow, pointing the way the column is sorted — turned upright by CSS for an ascending
 * column, so toggling the sort reads as the arrow itself flipping over. An unsorted column keeps
 * the arrow too, faint: it holds the width the sorted arrow will need, and hints that the header
 * sorts before anyone clicks it.
 */
function SortIcon({ direction }: { direction: SortDirection | false }) {
  return (
    <svg
      className={styles['DataGrid-SortIcon']}
      data-direction={direction || undefined}
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 2.25v7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M3 6.75 6 9.75l3-3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Which rows are picked out, and which are opened up, both travel in and out of the grid as lists
 * of row ids — while the table keeps each of them as a record. Both directions are here so the
 * two shapes never have to be juggled anywhere else.
 */
function toRowRecord(ids: string[]): Record<string, boolean> {
  return Object.fromEntries(ids.map((id) => [id, true]));
}

function toMarkedIds(record: Record<string, boolean>): string[] {
  return Object.keys(record).filter((id) => record[id]);
}

/**
 * Whether shift was down for a checkbox toggle, which turns it into a range. The native event
 * behind the toggle is a click or a key press, and both carry `shiftKey` — but the checkbox types
 * it as a bare `Event`, so it is asked rather than assumed.
 */
function isShiftHeld(details: { event: Event }): boolean {
  return 'shiftKey' in details.event && details.event.shiftKey === true;
}

/** The checkbox in the selection column, checked, half-checked for the header, or clear. */
function SelectionCheckbox({
  checked,
  indeterminate,
  disabled,
  label,
  onCheckedChange,
}: {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  label: string;
  onCheckedChange: (checked: boolean, details: { event: Event }) => void;
}) {
  return (
    <Checkbox.Root
      className={styles['DataGrid-Checkbox']}
      checked={checked}
      indeterminate={indeterminate}
      disabled={disabled}
      aria-label={label}
      onCheckedChange={onCheckedChange}
    >
      <Checkbox.Indicator>
        {indeterminate ? (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
            <path d="M2 5H8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        ) : undefined}
      </Checkbox.Indicator>
    </Checkbox.Root>
  );
}

/**
 * The picture the pointer carries while a column or a row is being moved.
 *
 * Left to itself the browser drags a likeness of whatever was grabbed, which makes a drag from a
 * grip look nothing like a drag from the header. It also takes that picture only once the
 * dragstart handler has returned — by which time whatever is being carried has already been faded
 * in the place it came from, so the likeness comes out faded too. Both are answered by copying it
 * off screen and handing the browser that instead: one picture, at full strength, whichever part
 * of it the drag began from.
 */
function createDragImage(node: HTMLElement): HTMLElement | null {
  const section = node.closest('thead, tbody');
  const table = node.closest('table');
  const root = table?.parentElement;
  if (!section || !table || !root) return null;

  const { width, height } = node.getBoundingClientRect();
  const copy = node.cloneNode(true) as HTMLElement;
  // The grips and the resize handles are for working the grid, not for looking at.
  copy.querySelectorAll('[data-control]').forEach((control) => control.remove());
  // The fade marking where something came from belongs to the original, not to its likeness.
  copy.removeAttribute('data-dragging');
  copy.querySelectorAll('[data-dragging]').forEach((cell) => cell.removeAttribute('data-dragging'));
  copy.style.width = `${width}px`;
  copy.style.height = `${height}px`;

  // A row already spans the picture; a single header cell needs a row put around it. Either way
  // the cells are given the widths they were measured at, since the copy has no colgroup and
  // would otherwise lay itself out from its contents.
  let content = copy;
  if (node.tagName === 'TR') {
    // The row as it looked in the instant it was picked up, hover and all, carried on the copy
    // rather than left to the copy's own surroundings — where a striped row would be striped by
    // being the only row there is. Anything left transparent falls through to the grid's surface,
    // which is opaque, so the page never reads through a row held in the air.
    copy.style.backgroundColor = getComputedStyle(node).backgroundColor;
    const cells = Array.from(node.children) as HTMLElement[];
    Array.from(copy.children).forEach((cell, index) => {
      const source = cells[index];
      if (source) (cell as HTMLElement).style.width = `${source.getBoundingClientRect().width}px`;
    });
  } else {
    const row = node.closest('tr');
    if (!row) return null;
    content = row.cloneNode(false) as HTMLElement;
    content.appendChild(copy);
  }

  // The ancestors are copied without their children: what is being carried is styled partly
  // through them, and nothing else belongs in the picture.
  const sectionCopy = section.cloneNode(false) as HTMLElement;
  const tableCopy = table.cloneNode(false) as HTMLElement;
  const rootCopy = root.cloneNode(false) as HTMLElement;
  sectionCopy.appendChild(content);
  tableCopy.appendChild(sectionCopy);
  rootCopy.appendChild(tableCopy);

  tableCopy.style.width = `${width}px`;
  tableCopy.style.tableLayout = 'fixed';
  rootCopy.style.position = 'fixed';
  rootCopy.style.top = '-10000px';
  rootCopy.style.left = '0';
  // Sized to what it holds rather than to that thing's own width, which the grid's border would
  // otherwise eat two pixels of — enough for its scrollbar to turn up in the picture.
  rootCopy.style.width = 'fit-content';
  rootCopy.style.overflow = 'hidden';
  rootCopy.style.pointerEvents = 'none';
  return rootCopy;
}

/**
 * The grip that picks a column or a row up.
 *
 * Dragging a header is the obvious way to move a column and the one most people reach for, but
 * dragging is not a gesture a keyboard has — so the grip carries the arrow keys as well, and is a
 * smaller, more deliberate thing to drag by. For a row it is the only handle there is: a row is
 * also something to click, to select and to read text out of, and making the whole of it
 * draggable would put those in each other's way.
 *
 * It sits in space the grid already had, out of sight until its header or row is pointed at, so
 * turning reordering on neither shifts the cells about nor litters the grid with handles.
 */
function ReorderGrip({
  axis,
  className,
  label,
  unavailable,
  onMove,
  dragProps,
}: {
  axis: 'horizontal' | 'vertical';
  className: string;
  label: string;
  /** Why the grip does nothing, when it does nothing. */
  unavailable?: string;
  onMove: (to: 'previous' | 'next' | 'start' | 'end') => void;
  dragProps: React.HTMLAttributes<HTMLElement> & { draggable?: boolean };
}) {
  const previousKey = axis === 'horizontal' ? 'ArrowLeft' : 'ArrowUp';
  const nextKey = axis === 'horizontal' ? 'ArrowRight' : 'ArrowDown';
  const inert = unavailable !== undefined;

  return (
    <button
      type="button"
      className={className}
      data-control="reorder"
      aria-label={label}
      // Marked rather than `disabled`, which would take the grip out of the tab order and so out
      // of reach of anyone looking for the reason it is doing nothing.
      aria-disabled={inert || undefined}
      title={unavailable}
      onKeyDown={(event) => {
        if (inert) return;
        if (event.key === previousKey) onMove('previous');
        else if (event.key === nextKey) onMove('next');
        else if (event.key === 'Home') onMove('start');
        else if (event.key === 'End') onMove('end');
        else return;
        // Otherwise the arrows scroll the grid out from under whatever is being moved.
        event.preventDefault();
      }}
      {...(inert ? {} : dragProps)}
    >
      <svg
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="4" cy="2.5" r="1" />
        <circle cx="8" cy="2.5" r="1" />
        <circle cx="4" cy="6" r="1" />
        <circle cx="8" cy="6" r="1" />
        <circle cx="4" cy="9.5" r="1" />
        <circle cx="8" cy="9.5" r="1" />
      </svg>
    </button>
  );
}

/**
 * The chevron that opens a row onto the panel underneath it.
 *
 * Unlike the reorder grip it is never hidden: it is the only sign that a row has anything more
 * behind it, and a handle nobody can see is a panel nobody finds. It turns rather than swapping
 * icon, so the same shape points at the row while it is shut and at the panel once it is open.
 */
function ExpandToggle({
  expanded,
  controls,
  label,
  onToggle,
}: {
  expanded: boolean;
  /** The panel this opens, named only while there is one — a shut row controls nothing. */
  controls?: string;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className={styles['DataGrid-ExpandToggle']}
      data-control="expand"
      aria-label={label}
      aria-expanded={expanded}
      aria-controls={controls}
      onClick={onToggle}
    >
      <svg
        className={styles['DataGrid-ExpandIcon']}
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="m4.5 2.5 3.5 3.5-3.5 3.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

/**
 * The strip down a column's trailing edge that drags it wider or narrower. It is a focusable
 * separator rather than a bare handle, because dragging is not something a keyboard can do: the
 * same element answers to the arrow keys, and reports the width it sits at so the change is heard
 * as well as seen.
 */
function ResizeHandle<TData>({
  header,
  table,
  label,
  resizeMode,
}: {
  header: Header<TData, unknown>;
  table: Table<TData>;
  label: string;
  resizeMode: ColumnResizeMode;
}) {
  const column = header.column;
  const size = column.getSize();
  const { minSize, maxSize } = column.columnDef;
  const isResizing = column.getIsResizing();
  const startDrag = header.getResizeHandler();

  function resizeBy(delta: number) {
    // Clamped here as well as on the way out, so a run of presses against the minimum does not
    // bank a width the column will never show.
    const next = Math.min(Math.max(size + delta, minSize ?? 0), maxSize ?? Number.MAX_SAFE_INTEGER);
    table.setColumnSizing((sizing) => ({ ...sizing, [column.id]: next }));
  }

  return (
    <span
      className={styles['DataGrid-ResizeHandle']}
      data-control="resize"
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={Math.round(size)}
      aria-valuemin={minSize}
      // Left off where the column has no ceiling of its own: "as wide as you like" is not a number
      // worth reading out.
      aria-valuemax={
        maxSize !== undefined && maxSize < Number.MAX_SAFE_INTEGER ? maxSize : undefined
      }
      aria-valuetext={`${Math.round(size)} pixels`}
      tabIndex={0}
      data-resizing={isResizing || undefined}
      // Left where it is until the drag ends, the handle would be the only thing not moving; it
      // travels with the pointer instead, to show where the edge is about to land.
      style={
        resizeMode === 'onEnd' && isResizing
          ? { transform: `translateX(${table.getState().columnSizingInfo.deltaOffset ?? 0}px)` }
          : undefined
      }
      onMouseDown={startDrag}
      onTouchStart={startDrag}
      onDoubleClick={() => column.resetSize()}
      onKeyDown={(event) => {
        const step = event.shiftKey ? RESIZE_STEP_LARGE : RESIZE_STEP;
        if (event.key === 'ArrowLeft') resizeBy(-step);
        else if (event.key === 'ArrowRight') resizeBy(step);
        else if (event.key === 'Home') column.resetSize();
        else return;
        // Otherwise the arrow keys scroll the grid sideways out from under the handle.
        event.preventDefault();
      }}
    />
  );
}

export interface DataGridProps<TData> {
  className?: string;
  /** One entry per row, in the order they are rendered unless a sort reorders them. */
  data: TData[];
  /** Column definitions from `@tanstack/react-table`. */
  columns: ColumnDef<TData, unknown>[];
  /** Replaces the rows with a loading message and marks the grid busy. */
  loading?: boolean;
  /** Shown in place of the rows when `data` is empty. */
  emptyText?: string;
  /** Tints every other row so long rows stay easy to follow across. */
  striped?: boolean;
  /** Draws vertical rules between columns. */
  bordered?: boolean;
  /** Pins the header to the top of the grid while the rows scroll under it. */
  stickyHeader?: boolean;
  /**
   * Lets the header of every column toggle its sort — ascending, descending, then back to the
   * original order. Shift-click a second header to sort by it within the first. Individual
   * columns opt out with `enableSorting: false` in their column definition.
   */
  sortable?: boolean;
  /** The sort to start from, for a grid that keeps its own sort state. */
  defaultSorting?: SortingState;
  /** The sort to show, for a grid whose sort state lives in the caller. */
  sorting?: SortingState;
  /** Called with the new sort whenever a header is toggled. */
  onSortingChange?: (sorting: SortingState) => void;
  /**
   * Leaves `data` in the order it was given, for sorting done on the server: the headers still
   * report the sort and call `onSortingChange`, but the rows are no longer reordered here.
   */
  manualSorting?: boolean;
  /**
   * Adds a leading column of checkboxes for picking rows out, with one in the header that takes
   * or clears the lot. Shift-click a second checkbox to reach every row between it and the last
   * one toggled.
   */
  selectable?: boolean;
  /** The rows to start with selected, for a grid that keeps its own selection. */
  defaultSelection?: string[];
  /** The rows to show as selected, for a grid whose selection lives in the caller. */
  selection?: string[];
  /**
   * Called with the ids of the selected rows and the rows themselves, so neither has to be looked
   * up again. Ids come from `getRowId`, or are positions in `data` without it.
   */
  onSelectionChange?: (selection: string[], rows: TData[]) => void;
  /**
   * The id to know a row by. Selection is held as ids, so without this a row is only ever its
   * position in `data` — and a refetch that reorders the rows moves the selection with the
   * positions rather than with the rows.
   */
  getRowId?: (row: TData, index: number) => string;
  /** Names the header checkbox for screen readers. */
  selectAllLabel?: string;
  /** Names a row's checkbox for screen readers. Give it the row's own name where there is one. */
  selectRowLabel?: (row: Row<TData>) => string;
  /**
   * Puts a drag handle on the trailing edge of every column header. A resizable grid sizes its
   * columns in pixels — `size`, `minSize` and `maxSize` in the column definition — and scrolls
   * sideways rather than stretching to fill its container. Individual columns opt out with
   * `enableResizing: false`.
   */
  resizable?: boolean;
  /**
   * Whether the columns follow the pointer through a drag, or hold still until it is released.
   * `'onEnd'` is the cheaper of the two on a grid with a lot of rows in it.
   */
  columnResizeMode?: ColumnResizeMode;
  /** The widths to start from, in pixels and keyed by column id, for a grid that keeps its own. */
  defaultColumnSizing?: ColumnSizingState;
  /** The widths to show, for a grid whose column sizing lives in the caller. */
  columnSizing?: ColumnSizingState;
  /** Called with the new widths whenever a column is resized. */
  onColumnSizingChange?: (columnSizing: ColumnSizingState) => void;
  /** Names a column's resize handle for screen readers. Give it the column's own name. */
  resizeColumnLabel?: (header: Header<TData, unknown>) => string;
  /**
   * Lets a column be moved into a different place in the grid, by dragging its header or by the
   * grip in the header's leading edge — which takes the arrow keys to move the column one place
   * at a time, and home and end to send it to either end.
   */
  reorderableColumns?: boolean;
  /** The order to start from, as a list of column ids, for a grid that keeps its own. */
  defaultColumnOrder?: string[];
  /** The order to show, for a grid whose column order lives in the caller. */
  columnOrder?: string[];
  /** Called with the new order whenever a column is moved. */
  onColumnOrderChange?: (columnOrder: string[]) => void;
  /** Names a column's reorder grip for screen readers. Give it the column's own name. */
  reorderColumnLabel?: (header: Header<TData, unknown>) => string;
  /**
   * Adds a leading gutter of grips for dragging rows into a different order, with the arrow keys
   * to move a row one place at a time and home and end to send it to either end.
   *
   * A sort is the other answer to what order the rows are in, and it wins: while any column is
   * sorted the grips report themselves unavailable rather than moving a row somewhere the sort
   * would put it straight back from. Both can be turned on together — clearing the sort hands the
   * rows back.
   */
  reorderableRows?: boolean;
  /** The order to start from, as a list of row ids, for a grid that keeps its own. */
  defaultRowOrder?: string[];
  /** The order to show, for a grid whose row order lives in the caller. */
  rowOrder?: string[];
  /**
   * Called with the ids of every row in its new order and the rows themselves, so neither has to
   * be looked up again. Ids come from `getRowId`, or are positions in `data` without it.
   */
  onRowOrderChange?: (rowOrder: string[], rows: TData[]) => void;
  /** Names a row's reorder grip for screen readers. Give it the row's own name where there is one. */
  reorderRowLabel?: (row: Row<TData>) => string;
  /**
   * What a row opens onto: whatever this returns is rendered in a panel of its own directly under
   * the row, spanning the full width of the grid rather than sitting inside a column. Giving it at
   * all is what puts the chevrons in — there is no separate switch, since a row cannot be opened
   * onto nothing.
   *
   * More than one row can be open at a time, and which are stays with the row ids, so opening a
   * row survives a sort, a drag into a new place, and a refetch that reorders `data`.
   */
  renderExpanded?: (row: Row<TData>) => React.ReactNode;
  /**
   * Which rows have a panel behind them, for a grid where only some do. Rows this turns down keep
   * their place in the gutter but show no chevron. Every row has one without it.
   */
  getRowCanExpand?: (row: Row<TData>) => boolean;
  /**
   * Whether more than one row can be open at a time. Turned off, opening a row shuts whichever
   * one was open before it, which suits a panel tall enough that two of them would push the rest
   * of the grid off the screen.
   *
   * It governs what opening a row does, so a grid handed several open rows through
   * `defaultExpanded` or `expanded` shows them all until someone opens the next one. That keeps
   * it from quietly overruling a caller holding the state itself.
   *
   * @default true
   */
  expandMultiple?: boolean;
  /** The rows to start with open, for a grid that keeps track of that itself. */
  defaultExpanded?: string[];
  /** The rows to show as open, for a grid whose expansion lives in the caller. */
  expanded?: string[];
  /**
   * Called with the ids of the open rows and the rows themselves, so neither has to be looked up
   * again. Ids come from `getRowId`, or are positions in `data` without it.
   */
  onExpandedChange?: (expanded: string[], rows: TData[]) => void;
  /** Names a row's expand toggle for screen readers. Give it the row's own name where there is one. */
  expandRowLabel?: (row: Row<TData>) => string;
  /**
   * Which cells can be edited, for a grid where only some of an editable column's cells can be —
   * a total that is worked out rather than typed in, a row that has been locked. It refines the
   * column's own `editable`, and cannot turn a cell on that the column leaves off.
   */
  getCellCanEdit?: (cell: Cell<TData, unknown>) => boolean;
  /** The cell to start with an editor open in, for a grid that keeps its own editing state. */
  defaultEditing?: DataGridCellPosition | null;
  /**
   * The cell to show an editor in, for a grid whose editing state lives in the caller. `null` for
   * none. A position naming a cell that is gone, or one no column lets be edited, shows no editor.
   */
  editing?: DataGridCellPosition | null;
  /** Called with the cell an editor opens in, and with `null` when it closes. */
  onEditingChange?: (editing: DataGridCellPosition | null) => void;
  /**
   * Called once an edit is committed and the value has actually changed. The grid never writes to
   * `data` itself — it says what was edited and to what, and the caller decides what to do about
   * it. `value` is `unknown` because it spans every column; narrow it on `columnId`.
   */
  onCellValueChange?: (change: DataGridCellChange<TData>) => void;
  /**
   * Read out along with an editable cell, since nothing about the cell itself says it can be
   * opened.
   *
   * @default 'Press Enter to edit'
   */
  editCellHint?: string;
  style?: React.CSSProperties;
  onRowClick?: (row: Row<TData>) => void;
}

export function DataGrid<TData>({
  data,
  columns,
  className,
  loading = false,
  emptyText = 'No data',
  striped = false,
  bordered = false,
  stickyHeader = false,
  sortable = false,
  defaultSorting,
  sorting: sortingProp,
  onSortingChange,
  manualSorting = false,
  selectable = false,
  defaultSelection,
  selection: selectionProp,
  onSelectionChange,
  getRowId,
  selectAllLabel = 'Select all rows',
  selectRowLabel = () => 'Select row',
  resizable = false,
  columnResizeMode = 'onChange',
  defaultColumnSizing,
  columnSizing: columnSizingProp,
  onColumnSizingChange,
  resizeColumnLabel = () => 'Resize column',
  reorderableColumns = false,
  defaultColumnOrder,
  columnOrder: columnOrderProp,
  onColumnOrderChange,
  reorderColumnLabel = () => 'Reorder column',
  reorderableRows = false,
  defaultRowOrder,
  rowOrder: rowOrderProp,
  onRowOrderChange,
  reorderRowLabel = () => 'Reorder row',
  renderExpanded,
  getRowCanExpand,
  expandMultiple = true,
  defaultExpanded,
  expanded: expandedProp,
  onExpandedChange,
  expandRowLabel = () => 'Expand row',
  getCellCanEdit,
  defaultEditing,
  editing: editingProp,
  onEditingChange,
  onCellValueChange,
  editCellHint = 'Press Enter to edit',
  onRowClick,
  ...rest
}: DataGridProps<TData>) {
  // Distinguishes this grid's header labels from another grid's on the same page.
  const gridId = React.useId();

  const [uncontrolledSorting, setUncontrolledSorting] = React.useState<SortingState>(
    defaultSorting ?? [],
  );
  const isSortingControlled = sortingProp !== undefined;
  const sorting = isSortingControlled ? sortingProp : uncontrolledSorting;

  // The table hands back either the next sort or a function of the current one; both reach the
  // caller as a plain array, so `onSortingChange` never has to unwrap an updater.
  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    const next = typeof updater === 'function' ? updater(sorting) : updater;
    if (!isSortingControlled) setUncontrolledSorting(next);
    onSortingChange?.(next);
  };

  const [uncontrolledSelection, setUncontrolledSelection] = React.useState<string[]>(
    defaultSelection ?? [],
  );
  const isSelectionControlled = selectionProp !== undefined;
  const selectedIds = isSelectionControlled ? selectionProp : uncontrolledSelection;
  const rowSelection: RowSelectionState = toRowRecord(selectedIds);

  // The row a shift-click measures its range from: whichever checkbox was last toggled on its own.
  const selectionAnchor = React.useRef<string | null>(null);

  // Declared rather than assigned, so it can reach `table` — created just below — at the point it
  // actually runs.
  function commitSelection(nextIds: string[]) {
    if (!isSelectionControlled) setUncontrolledSelection(nextIds);
    if (!onSelectionChange) return;
    const byId = table.getCoreRowModel().rowsById;
    onSelectionChange(
      nextIds,
      nextIds.map((id) => byId[id]?.original).filter((row): row is TData => row !== undefined),
    );
  }

  const handleRowSelectionChange: OnChangeFn<RowSelectionState> = (updater) => {
    const next = typeof updater === 'function' ? updater(rowSelection) : updater;
    commitSelection(toMarkedIds(next));
  };

  const [uncontrolledColumnSizing, setUncontrolledColumnSizing] = React.useState<ColumnSizingState>(
    defaultColumnSizing ?? {},
  );
  const isColumnSizingControlled = columnSizingProp !== undefined;
  const columnSizing = isColumnSizingControlled ? columnSizingProp : uncontrolledColumnSizing;

  const handleColumnSizingChange: OnChangeFn<ColumnSizingState> = (updater) => {
    const next = typeof updater === 'function' ? updater(columnSizing) : updater;
    if (!isColumnSizingControlled) setUncontrolledColumnSizing(next);
    onColumnSizingChange?.(next);
  };

  const [uncontrolledColumnOrder, setUncontrolledColumnOrder] = React.useState<ColumnOrderState>(
    defaultColumnOrder ?? [],
  );
  const isColumnOrderControlled = columnOrderProp !== undefined;
  const columnOrder = isColumnOrderControlled ? columnOrderProp : uncontrolledColumnOrder;

  const handleColumnOrderChange: OnChangeFn<ColumnOrderState> = (updater) => {
    const next = typeof updater === 'function' ? updater(columnOrder) : updater;
    if (!isColumnOrderControlled) setUncontrolledColumnOrder(next);
    onColumnOrderChange?.(next);
  };

  const [uncontrolledRowOrder, setUncontrolledRowOrder] = React.useState<string[]>(
    defaultRowOrder ?? [],
  );
  const isRowOrderControlled = rowOrderProp !== undefined;
  const rowOrder = isRowOrderControlled ? rowOrderProp : uncontrolledRowOrder;

  // Ids are worked out from `data` as it arrived, so a row answers to the same name whatever
  // place it has since been dragged into.
  const rowIds = React.useMemo(
    () => data.map((row, index) => (getRowId ? getRowId(row, index) : String(index))),
    [data, getRowId],
  );

  /**
   * `data` in the order the grid shows it, with the ids travelling alongside. The table has no
   * notion of a row order of its own — a row is wherever it sits in the array — so the array is
   * rearranged before it ever gets there.
   */
  const ordered = React.useMemo(() => {
    if (!reorderableRows || rowOrder.length === 0) return { rows: data, ids: rowIds };
    const left = new Map(rowIds.map((id, index) => [id, index]));
    const indexes: number[] = [];
    for (const id of rowOrder) {
      const index = left.get(id);
      if (index !== undefined) {
        indexes.push(index);
        left.delete(id);
      }
    }
    // Rows the order says nothing about — ones that have arrived since it was set — keep the
    // place `data` gave them and follow the ones it names.
    for (const index of left.values()) indexes.push(index);
    return { rows: indexes.map((i) => data[i]), ids: indexes.map((i) => rowIds[i]) };
  }, [reorderableRows, rowOrder, data, rowIds]);

  // A row cannot be opened onto nothing, so the content is the switch: there is no separate
  // `expandable` prop to get out of step with it.
  const expandable = renderExpanded !== undefined;

  const [uncontrolledExpanded, setUncontrolledExpanded] = React.useState<string[]>(
    defaultExpanded ?? [],
  );
  const isExpandedControlled = expandedProp !== undefined;
  const expandedIds = isExpandedControlled ? expandedProp : uncontrolledExpanded;
  const expandedState: ExpandedState = toRowRecord(expandedIds);

  function commitExpanded(nextIds: string[]) {
    if (!isExpandedControlled) setUncontrolledExpanded(nextIds);
    if (!onExpandedChange) return;
    const byId = table.getCoreRowModel().rowsById;
    onExpandedChange(
      nextIds,
      nextIds.map((id) => byId[id]?.original).filter((row): row is TData => row !== undefined),
    );
  }

  const handleExpandedChange: OnChangeFn<ExpandedState> = (updater) => {
    const next = typeof updater === 'function' ? updater(expandedState) : updater;
    // `true` is the table's shorthand for every row at once. The chevrons never ask for it, but
    // the table's own api can, so it is spelled back out as the ids it stands for.
    const nextIds =
      next === true ? Object.keys(table.getCoreRowModel().rowsById) : toMarkedIds(next);

    if (expandMultiple) {
      commitExpanded(nextIds);
      return;
    }
    // Only one row open at a time: the row just opened shuts whichever was open before it. A
    // change that opens nothing is a row being shut, and is passed through as it is.
    const opened = nextIds.filter((id) => !expandedIds.includes(id));
    commitExpanded(opened.length > 0 ? opened.slice(-1) : nextIds);
  };

  const [uncontrolledEditing, setUncontrolledEditing] = React.useState<DataGridCellPosition | null>(
    defaultEditing ?? null,
  );
  const isEditingControlled = editingProp !== undefined;
  const editing = isEditingControlled ? editingProp : uncontrolledEditing;

  function setEditingState(next: DataGridCellPosition | null) {
    if (!isEditingControlled) setUncontrolledEditing(next);
    onEditingChange?.(next);
  }

  // The key press that opened the editor, where one did, so the first character typed is not lost
  // between the cell and the control. It belongs to the session rather than to the grid's state,
  // which is why it is a ref: reading it back does not want a redraw.
  const typedKey = React.useRef<string | undefined>(undefined);

  // Whether the open editor's draft has been turned down, which is what the cell's ring is drawn
  // from — the editor knows, but the `<td>` around it is what shows it.
  const [editInvalid, setEditInvalid] = React.useState(false);

  // The `<td>` to put focus back into once an editor closes, applied after the grid has redrawn
  // without it. The browser does not reliably fire a blur for an element that has been removed,
  // so focus is placed rather than waited for.
  const pendingFocus = React.useRef<{ rowId: string; columnId: string } | null>(null);
  const tableRef = React.useRef<HTMLDivElement>(null);

  // What is being carried and what it is over, which together draw the line showing where it
  // would land. Held as state rather than a ref because the grid redraws around it.
  const [drag, setDrag] = React.useState<{ id: string; overId: string | null; after: boolean }>();
  const [rowDrag, setRowDrag] = React.useState<{
    id: string;
    overId: string | null;
    after: boolean;
  }>();
  // Moving something by keyboard changes nothing a screen reader would otherwise notice, so the
  // new position is said out loud.
  const [announcement, setAnnouncement] = React.useState('');

  // The copy the browser photographs for the drag. It has to sit in the document to be
  // photographed at all, so it is held onto and taken back out again — on the tick after the
  // picture is taken, when the drag ends, and if the grid goes away mid-drag.
  const dragImage = React.useRef<HTMLElement | null>(null);
  const clearDragImage = React.useCallback(() => {
    dragImage.current?.remove();
    dragImage.current = null;
  }, []);
  React.useEffect(() => clearDragImage, [clearDragImage]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: ordered.rows,
    columns,
    // Rearranging `data` would otherwise rename every row it moved, since a row without an id of
    // its own is only ever its position in the array. The ids are pinned to where each row came
    // from instead, so a selection or a stored order survives the move.
    getRowId: reorderableRows ? (_row: TData, index: number) => ordered.ids[index] : getRowId,
    state: { sorting, rowSelection, columnSizing, columnOrder, expanded: expandedState },
    onSortingChange: handleSortingChange,
    onRowSelectionChange: handleRowSelectionChange,
    onExpandedChange: handleExpandedChange,
    onColumnSizingChange: handleColumnSizingChange,
    onColumnOrderChange: handleColumnOrderChange,
    enableSorting: sortable,
    enableRowSelection: selectable,
    // Without this a row stands for its children rather than for a panel, and every row with no
    // children reports itself shut for good.
    getRowCanExpand: expandable ? (row: Row<TData>) => getRowCanExpand?.(row) ?? true : undefined,
    // Which rows are open is keyed by row id and belongs to the caller, so it outlives a refetch
    // the way a selection does rather than being cleared by one.
    autoResetExpanded: false,
    enableColumnResizing: resizable,
    columnResizeMode,
    // Every column starts ascending, numbers included: the table would otherwise open numeric
    // columns descending, so which way a header sorted first would depend on its data type.
    // A column that genuinely reads better largest-first sets `sortDescFirst` on itself.
    sortDescFirst: false,
    manualSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  // While a column is on the move the whole grid takes the resize cursor and stops selecting text,
  // so a drag that wanders off the handle still reads as a drag.
  const isResizingColumn = Boolean(table.getState().columnSizingInfo.isResizingColumn);

  const cls = cx(
    styles.DataGrid,
    striped && styles.DataGrid_striped,
    bordered && styles.DataGrid_bordered,
    isResizingColumn && styles.DataGrid_resizing,
    className,
  );

  const theadCls = cx(styles['DataGrid-Head'], stickyHeader && styles['DataGrid-Head_sticky']);

  const rows = table.getRowModel().rows;
  const isEmpty = !loading && rows.length === 0;
  // The selection column is rendered beside the table's own columns rather than as one of them,
  // so it has to be counted back in for the row that spans the grid while loading or empty.
  const columnCount =
    table.getVisibleLeafColumns().length +
    (selectable ? 1 : 0) +
    (reorderableRows ? 1 : 0) +
    (expandable ? 1 : 0);
  // Only worth numbering the columns once a second one is in the sort.
  const showSortIndex = sorting.length > 1;
  // A resizable grid is laid out from its column widths rather than from its contents, so the
  // table is exactly as wide as the columns add up to and the grid scrolls to reach the rest.
  const totalWidth =
    table.getTotalSize() +
    (selectable ? SELECT_COLUMN_WIDTH : 0) +
    (reorderableRows ? ROW_HANDLE_COLUMN_WIDTH : 0) +
    (expandable ? EXPAND_COLUMN_WIDTH : 0);

  /**
   * Selecting a row, and — when shift is down — every row between it and the anchor. The range is
   * taken from the order the rows are on screen in, so it follows what was shift-clicked rather
   * than the order `data` happened to arrive in.
   */
  function toggleRowSelected(row: Row<TData>, checked: boolean, extendRange: boolean) {
    const anchor = selectionAnchor.current;
    selectionAnchor.current = row.id;

    const order = rows.map((r) => r.id);
    const from = anchor === null ? -1 : order.indexOf(anchor);
    const to = order.indexOf(row.id);

    if (!extendRange || from === -1 || to === -1 || from === to) {
      row.toggleSelected(checked);
      return;
    }

    const range = order.slice(Math.min(from, to), Math.max(from, to) + 1);
    const inRange = new Set(range);
    // Rows already selected keep their place in the list, so ids stay in the order they were
    // picked rather than being shuffled by every range.
    const kept = checked ? selectedIds : selectedIds.filter((id) => !inRange.has(id));
    commitSelection(checked ? [...kept, ...range.filter((id) => !kept.includes(id))] : kept);
  }

  const columnIds = table.getVisibleLeafColumns().map((column) => column.id);

  /**
   * Moves a column into a gap — the space between two columns rather than a column itself, so
   * that dropping onto the trailing half of the third column means the same thing whether the
   * column being carried came from its left or from its right.
   */
  function moveColumnToGap(id: string, gap: number, announce: boolean) {
    const from = columnIds.indexOf(id);
    if (from === -1) return;
    // A gap to the right of where the column already is closes up by one as the column leaves it.
    const to = Math.min(Math.max(gap > from ? gap - 1 : gap, 0), columnIds.length - 1);
    if (from !== to) {
      const next = [...columnIds];
      next.splice(to, 0, next.splice(from, 1)[0]);
      table.setColumnOrder(next);
    }
    // Said even when the column did not budge, so that running into either end is audible rather
    // than simply silent.
    if (announce) setAnnouncement(`Column moved to position ${to + 1} of ${columnIds.length}`);
  }

  function moveColumn(id: string, to: 'previous' | 'next' | 'start' | 'end') {
    const from = columnIds.indexOf(id);
    if (from === -1) return;
    const gap =
      to === 'previous'
        ? from - 1
        : to === 'next'
          ? from + 2
          : to === 'start'
            ? 0
            : columnIds.length;
    moveColumnToGap(id, gap, true);
  }

  // A column saying its cells can be edited is what turns editing on — there is no grid-level
  // switch to get out of step with it, the way `renderExpanded` is its own switch for expansion.
  const editableGrid = table
    .getAllLeafColumns()
    .some((column) => editorMeta(column.columnDef as ColumnDef<TData, unknown>)?.editable === true);

  /** Whether this one cell can be edited: its column says so, and nothing turns it down. */
  function canEditCell(cell: Cell<TData, unknown>): boolean {
    const meta = editorMeta(cell.column.columnDef as ColumnDef<TData, unknown>);
    if (meta?.editable !== true) return false;
    return getCellCanEdit ? getCellCanEdit(cell) : true;
  }

  // A cell has no name of its own for a screen reader to read, so the editor inside it borrows the
  // column header's — which already carries an id, put there for the header's own sake.
  const headerLabelIds = new Map(
    table.getLeafHeaders().map((header) => [header.column.id, `${gridId}-${header.id}`]),
  );

  const editHintId = `${gridId}-edit-hint`;

  /**
   * The cell an editor is currently open in. Worked out from the position rather than held as one,
   * so a sort, a drag or a refetch that moves the row around keeps the editor with it — and a row
   * or column that has gone simply stops naming a cell.
   */
  const editingCell = (() => {
    if (!editing || !editableGrid) return undefined;
    const row = table.getRowModel().rowsById[editing.rowId];
    const cell = row?.getVisibleCells().find((c) => c.column.id === editing.columnId) as
      | Cell<TData, unknown>
      | undefined;
    return cell && canEditCell(cell) ? cell : undefined;
  })();

  // A row that has gone — a refetch, a filter — takes the edit with it rather than leaving the
  // grid holding a position that names nothing.
  React.useEffect(() => {
    if (editing && !editingCell && !isEditingControlled) setUncontrolledEditing(null);
  }, [editing, editingCell, isEditingControlled]);

  /** Every editable cell in the grid, in the order the DOM has them, which is reading order. */
  function editableCellNodes(): HTMLElement[] {
    const root = tableRef.current;
    if (!root) return [];
    return Array.from(root.querySelectorAll<HTMLElement>('td[data-editable]'));
  }

  function startEdit(cell: Cell<TData, unknown>, typed?: string) {
    typedKey.current = typed;
    setEditInvalid(false);
    setEditingState({ rowId: cell.row.id, columnId: cell.column.id });
  }

  /**
   * The end of an edit session: what it settled on is reported if it is different from what was
   * there, and focus is sent wherever the way it ended says it should go.
   */
  function closeEdit(
    cell: Cell<TData, unknown>,
    result: DataGridEditResult,
    after: DataGridEditAfter,
  ) {
    if (result.kind === 'commit') {
      const previousValue = cell.getValue();
      // Nothing changed is nothing to report: a caller writing straight into state would
      // otherwise redraw the grid for an edit that was opened and closed again.
      if (!Object.is(result.value, previousValue)) {
        onCellValueChange?.({
          row: cell.row.original,
          rowId: cell.row.id,
          columnId: cell.column.id,
          value: result.value,
          previousValue,
        });
      }
    }

    if (after === 'stay') {
      pendingFocus.current = { rowId: cell.row.id, columnId: cell.column.id };
    } else if (after === 'next' || after === 'previous') {
      const cells = editableCellNodes();
      const index = cells.findIndex(
        (node) => node.dataset.rowId === cell.row.id && node.dataset.columnId === cell.column.id,
      );
      const step = after === 'next' ? 1 : -1;
      // Running off either end leaves focus where it is rather than wrapping round to the other
      // side of the grid, which would read as the edit having jumped somewhere at random.
      const target = cells[index + step] ?? cells[index];
      pendingFocus.current = target
        ? { rowId: target.dataset.rowId ?? '', columnId: target.dataset.columnId ?? '' }
        : null;
    } else {
      pendingFocus.current = null;
    }

    typedKey.current = undefined;
    setEditInvalid(false);
    setEditingState(null);
  }

  // Focus is placed once the grid has redrawn without the editor in it: the `<td>` it belongs on
  // does not exist as a tab stop until then.
  React.useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (!target || editing) return;
    pendingFocus.current = null;
    // Matched by walking the cells rather than by a selector, since a row id is whatever
    // `getRowId` returned and need not be something a selector can be written around.
    editableCellNodes()
      .find(
        (node) => node.dataset.rowId === target.rowId && node.dataset.columnId === target.columnId,
      )
      ?.focus();
  }, [editing]);

  // A sort and a hand-set row order are two answers to the same question, and the sort wins: a
  // row dragged into third place under one would be moved straight back by it. So the grips stand
  // down for as long as a sort is on, rather than taking a drag they cannot honour.
  const rowsAreSorted = sorting.length > 0;
  const canDragRows = reorderableRows && !rowsAreSorted;
  const visibleRowIds = rows.map((row) => row.id);

  function commitRowOrder(next: string[]) {
    if (!isRowOrderControlled) setUncontrolledRowOrder(next);
    if (!onRowOrderChange) return;
    const byId = table.getCoreRowModel().rowsById;
    onRowOrderChange(
      next,
      next.map((id) => byId[id]?.original).filter((row): row is TData => row !== undefined),
    );
  }

  /** The row's counterpart to `moveColumnToGap`: the gap is the space between two rows. */
  function moveRowToGap(id: string, gap: number, announce: boolean) {
    const from = visibleRowIds.indexOf(id);
    if (from === -1) return;
    const to = Math.min(Math.max(gap > from ? gap - 1 : gap, 0), visibleRowIds.length - 1);
    if (from !== to) {
      const next = [...visibleRowIds];
      next.splice(to, 0, next.splice(from, 1)[0]);
      commitRowOrder(next);
    }
    if (announce) setAnnouncement(`Row moved to position ${to + 1} of ${visibleRowIds.length}`);
  }

  function moveRow(id: string, to: 'previous' | 'next' | 'start' | 'end') {
    const from = visibleRowIds.indexOf(id);
    if (from === -1) return;
    const gap =
      to === 'previous'
        ? from - 1
        : to === 'next'
          ? from + 2
          : to === 'start'
            ? 0
            : visibleRowIds.length;
    moveRowToGap(id, gap, true);
  }

  /** Which half of a header the pointer is over, and so which side of it the column would land. */
  function isAfterMidpoint(element: HTMLElement, clientX: number): boolean {
    const rect = element.getBoundingClientRect();
    return clientX > rect.left + rect.width / 2;
  }

  /** The same question asked of a row, which is rearranged up and down rather than across. */
  function isBelowMidpoint(element: HTMLElement, clientY: number): boolean {
    const rect = element.getBoundingClientRect();
    return clientY > rect.top + rect.height / 2;
  }

  /** Hands the browser a likeness of `node`, held at the point the pointer took hold of it. */
  function startDragImage(event: React.DragEvent, node: HTMLElement) {
    const image = createDragImage(node);
    if (!image) return;
    const rect = node.getBoundingClientRect();
    clearDragImage();
    dragImage.current = image;
    document.body.appendChild(image);
    event.dataTransfer.setDragImage(image, event.clientX - rect.left, event.clientY - rect.top);
    // Kept only as long as the browser needs to take its picture of it.
    window.setTimeout(clearDragImage, 0);
  }

  return (
    <div ref={tableRef} className={cls} {...rest}>
      <table
        className={cx(styles['DataGrid-Table'], resizable && styles['DataGrid-Table_fixed'])}
        style={resizable ? { width: totalWidth } : undefined}
        aria-busy={loading || undefined}
      >
        {resizable ? (
          <colgroup>
            {reorderableRows ? <col style={{ width: ROW_HANDLE_COLUMN_WIDTH }} /> : null}
            {selectable ? <col style={{ width: SELECT_COLUMN_WIDTH }} /> : null}
            {expandable ? <col style={{ width: EXPAND_COLUMN_WIDTH }} /> : null}
            {table.getVisibleLeafColumns().map((column) => (
              <col key={column.id} style={{ width: column.getSize() }} />
            ))}
          </colgroup>
        ) : null}
        <thead className={theadCls}>
          {table.getHeaderGroups().map((headerGroup, groupIndex) => (
            <tr key={headerGroup.id} className={styles['DataGrid-HeaderRow']}>
              {reorderableRows && groupIndex === 0 ? (
                <th
                  className={cx(styles['DataGrid-HeaderCell'], styles['DataGrid-HandleCell'])}
                  rowSpan={table.getHeaderGroups().length}
                >
                  {/* The gutter is empty to look at, but a column with no name at all is a hole
                      in the table for anyone reading it a cell at a time. */}
                  <span className={styles['DataGrid-SrOnly']}>Row order</span>
                </th>
              ) : null}
              {selectable && groupIndex === 0 ? (
                <th
                  className={cx(styles['DataGrid-HeaderCell'], styles['DataGrid-SelectCell'])}
                  rowSpan={table.getHeaderGroups().length}
                >
                  <SelectionCheckbox
                    checked={table.getIsAllRowsSelected()}
                    indeterminate={table.getIsSomeRowsSelected()}
                    disabled={rows.length === 0}
                    label={selectAllLabel}
                    onCheckedChange={(checked) => {
                      // Taking or clearing the lot leaves nothing sensible to measure a later
                      // shift-click against.
                      selectionAnchor.current = null;
                      table.toggleAllRowsSelected(checked);
                    }}
                  />
                </th>
              ) : null}
              {expandable && groupIndex === 0 ? (
                <th
                  className={cx(styles['DataGrid-HeaderCell'], styles['DataGrid-ExpandCell'])}
                  rowSpan={table.getHeaderGroups().length}
                >
                  {/* Nothing to show above a column of chevrons, but a column with no name at all
                      is a hole in the table for anyone reading it a cell at a time. */}
                  <span className={styles['DataGrid-SrOnly']}>Details</span>
                </th>
              ) : null}
              {headerGroup.headers.map((header) => {
                const canSort = header.column.getCanSort();
                const direction = header.column.getIsSorted();
                const label = header.isPlaceholder
                  ? null
                  : flexRender(header.column.columnDef.header, header.getContext());
                // A group header stands for several columns at once; there is no one column
                // behind it to pick up or to size.
                const isLeaf = header.subHeaders.length === 0;
                const canReorder = reorderableColumns && isLeaf && !header.isPlaceholder;
                const canResize = resizable && isLeaf && header.column.getCanResize();
                // A grip and a resize handle are controls sitting inside the header cell, and a
                // cell is named after everything in it — so left alone the column would announce
                // itself as "Reorder Name, Name, Resize Name". Pointing the cell at its own label
                // keeps the column's name the column's name.
                const labelId = `${gridId}-${header.id}`;
                const labelNames = !header.isPlaceholder && (canReorder || canResize);

                const dragProps = canReorder
                  ? {
                      draggable: true,
                      onDragStart: (event: React.DragEvent) => {
                        event.dataTransfer.effectAllowed = 'move';
                        // Firefox refuses to start a drag that carries nothing at all.
                        event.dataTransfer.setData('text/plain', header.column.id);

                        const cell = event.currentTarget.closest('th');
                        if (cell) startDragImage(event, cell);

                        setDrag({ id: header.column.id, overId: null, after: false });
                      },
                      onDragEnd: () => {
                        clearDragImage();
                        setDrag(undefined);
                      },
                    }
                  : {};

                return (
                  <th
                    key={header.id}
                    className={cx(
                      styles['DataGrid-HeaderCell'],
                      canSort && styles['DataGrid-HeaderCell_sortable'],
                    )}
                    colSpan={header.colSpan > 1 ? header.colSpan : undefined}
                    aria-sort={canSort ? ariaSort(direction) : undefined}
                    aria-labelledby={labelNames ? labelId : undefined}
                    data-dragging={drag?.id === header.column.id || undefined}
                    // The line marking where the column would land. Never drawn against the
                    // column being carried, where dropping would change nothing.
                    data-drop={
                      canReorder &&
                      drag &&
                      drag.overId === header.column.id &&
                      drag.id !== header.column.id
                        ? drag.after
                          ? 'after'
                          : 'before'
                        : undefined
                    }
                    onDragOver={
                      canReorder
                        ? (event) => {
                            if (!drag) return;
                            // Without this the drop is refused and the pointer shows the
                            // no-entry cursor the whole way across.
                            event.preventDefault();
                            event.dataTransfer.dropEffect = 'move';
                            const after = isAfterMidpoint(event.currentTarget, event.clientX);
                            setDrag((prev) =>
                              prev && (prev.overId !== header.column.id || prev.after !== after)
                                ? { ...prev, overId: header.column.id, after }
                                : prev,
                            );
                          }
                        : undefined
                    }
                    onDrop={
                      canReorder
                        ? (event) => {
                            event.preventDefault();
                            const index = columnIds.indexOf(header.column.id);
                            const gap = isAfterMidpoint(event.currentTarget, event.clientX)
                              ? index + 1
                              : index;
                            if (drag) moveColumnToGap(drag.id, gap, false);
                            setDrag(undefined);
                          }
                        : undefined
                    }
                  >
                    {canReorder ? (
                      <ReorderGrip
                        axis="horizontal"
                        className={styles['DataGrid-ReorderGrip']}
                        label={reorderColumnLabel(header)}
                        onMove={(to) => moveColumn(header.column.id, to)}
                        dragProps={dragProps}
                      />
                    ) : null}
                    {canSort ? (
                      <button
                        type="button"
                        className={styles['DataGrid-HeaderButton']}
                        data-sorted={direction || undefined}
                        onClick={header.column.getToggleSortingHandler()}
                        {...dragProps}
                      >
                        <span id={labelId} className={styles['DataGrid-HeaderLabel']}>
                          {label}
                        </span>
                        <SortIcon direction={direction} />
                        {showSortIndex && direction ? (
                          <span className={styles['DataGrid-SortIndex']}>
                            {header.column.getSortIndex() + 1}
                          </span>
                        ) : null}
                      </button>
                    ) : (
                      <span id={labelId} className={styles['DataGrid-HeaderLabel']} {...dragProps}>
                        {label}
                      </span>
                    )}
                    {/* Only the leaves carry a handle: a group header stands for several columns
                        at once, and there is no one width behind it to drag. */}
                    {canResize ? (
                      <ResizeHandle
                        header={header}
                        table={table}
                        label={resizeColumnLabel(header)}
                        resizeMode={columnResizeMode}
                      />
                    ) : null}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody className={styles['DataGrid-Body']}>
          {loading ? (
            <tr className={styles['DataGrid-Row']}>
              <td className={styles['DataGrid-Cell']} colSpan={columnCount}>
                <span className={styles['DataGrid-StateText']}>Loading…</span>
              </td>
            </tr>
          ) : isEmpty ? (
            <tr className={styles['DataGrid-Row']}>
              <td className={styles['DataGrid-Cell']} colSpan={columnCount}>
                <span className={styles['DataGrid-StateText']}>{emptyText}</span>
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const canExpand = expandable && row.getCanExpand();
              const isExpanded = canExpand && row.getIsExpanded();
              const detailId = `${gridId}-detail-${row.id}`;
              const isDragging = rowDrag?.id === row.id;
              // Which edge of this row the carried one would land against. Never drawn against the
              // row being carried, where dropping would change nothing.
              const dropEdge =
                canDragRows && rowDrag && rowDrag.overId === row.id && rowDrag.id !== row.id
                  ? rowDrag.after
                    ? 'after'
                    : 'before'
                  : undefined;

              const rowDragProps = canDragRows
                ? {
                    draggable: true,
                    onDragStart: (event: React.DragEvent) => {
                      event.dataTransfer.effectAllowed = 'move';
                      // Firefox refuses to start a drag that carries nothing at all.
                      event.dataTransfer.setData('text/plain', row.id);

                      const tr = event.currentTarget.closest('tr');
                      if (tr) startDragImage(event, tr);

                      setRowDrag({ id: row.id, overId: null, after: false });
                    },
                    onDragEnd: () => {
                      clearDragImage();
                      setRowDrag(undefined);
                    },
                  }
                : {};

              return (
                <React.Fragment key={row.id}>
                  <tr
                    className={cx(
                      styles['DataGrid-Row'],
                      onRowClick && styles['DataGrid-Row_clickable'],
                      row.getIsSelected() && styles['DataGrid-Row_selected'],
                    )}
                    data-dragging={isDragging || undefined}
                    // An open row hands its trailing edge to the panel below it, which is what the
                    // carried row would actually be landing under.
                    data-drop={isExpanded && dropEdge === 'after' ? undefined : dropEdge}
                    onDragOver={
                      canDragRows
                        ? (event) => {
                            if (!rowDrag) return;
                            // Without this the drop is refused and the pointer shows the no-entry
                            // cursor the whole way down.
                            event.preventDefault();
                            event.dataTransfer.dropEffect = 'move';
                            const after = isBelowMidpoint(event.currentTarget, event.clientY);
                            setRowDrag((prev) =>
                              prev && (prev.overId !== row.id || prev.after !== after)
                                ? { ...prev, overId: row.id, after }
                                : prev,
                            );
                          }
                        : undefined
                    }
                    onDrop={
                      canDragRows
                        ? (event) => {
                            event.preventDefault();
                            const index = visibleRowIds.indexOf(row.id);
                            const gap = isBelowMidpoint(event.currentTarget, event.clientY)
                              ? index + 1
                              : index;
                            if (rowDrag) moveRowToGap(rowDrag.id, gap, false);
                            setRowDrag(undefined);
                          }
                        : undefined
                    }
                    tabIndex={onRowClick ? 0 : undefined}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    onKeyDown={
                      onRowClick
                        ? (event) => {
                            // A row is not a button, so Enter and Space have to be wired up by hand
                            // for anyone reaching it from the keyboard.
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              onRowClick(row);
                            }
                          }
                        : undefined
                    }
                  >
                    {reorderableRows ? (
                      <td
                        className={cx(styles['DataGrid-Cell'], styles['DataGrid-HandleCell'])}
                        // Picking a row up is not the same as clicking it, so the grip keeps its
                        // click — and the key press behind it, which reaches the row first — to
                        // itself.
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => event.stopPropagation()}
                      >
                        <ReorderGrip
                          axis="vertical"
                          className={styles['DataGrid-RowGrip']}
                          label={reorderRowLabel(row)}
                          unavailable={rowsAreSorted ? SORTED_ROWS_HINT : undefined}
                          onMove={(to) => moveRow(row.id, to)}
                          dragProps={rowDragProps}
                        />
                      </td>
                    ) : null}
                    {selectable ? (
                      <td
                        className={cx(styles['DataGrid-Cell'], styles['DataGrid-SelectCell'])}
                        // Picking a row out is not the same as clicking it, so the checkbox keeps
                        // its click, and the key press behind it, to itself rather than letting
                        // either reach the row.
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => event.stopPropagation()}
                        onMouseDown={(event) => {
                          if (!event.shiftKey) return;
                          // Shift-clicking would otherwise have the browser stretch a text selection
                          // across the rows on the way. The range is this grid's to define, so the
                          // default is dropped — and the focus that goes with it is put back by hand.
                          event.preventDefault();
                          (event.target as HTMLElement)
                            .closest<HTMLElement>('[role="checkbox"]')
                            ?.focus();
                        }}
                      >
                        <SelectionCheckbox
                          checked={row.getIsSelected()}
                          disabled={!row.getCanSelect()}
                          label={selectRowLabel(row)}
                          onCheckedChange={(checked, details) =>
                            toggleRowSelected(row, checked, isShiftHeld(details))
                          }
                        />
                      </td>
                    ) : null}
                    {expandable ? (
                      <td
                        className={cx(styles['DataGrid-Cell'], styles['DataGrid-ExpandCell'])}
                        // Opening a row is not the same as clicking it, so the chevron keeps both
                        // its click and the key press behind it to itself.
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => event.stopPropagation()}
                      >
                        {canExpand ? (
                          <ExpandToggle
                            expanded={isExpanded}
                            controls={isExpanded ? detailId : undefined}
                            label={expandRowLabel(row)}
                            onToggle={() => row.toggleExpanded()}
                          />
                        ) : null}
                      </td>
                    ) : null}
                    {row.getVisibleCells().map((cell) => {
                      const canEdit = editableGrid && canEditCell(cell);
                      const isEditing = editingCell === cell;
                      const meta = canEdit
                        ? editorMeta(cell.column.columnDef as ColumnDef<TData, unknown>)
                        : undefined;
                      const errorId = `${gridId}-error-${cell.id}`;

                      return (
                        <td
                          key={cell.id}
                          className={cx(
                            styles['DataGrid-Cell'],
                            cell.column.getIsSorted() && styles['DataGrid-Cell_sorted'],
                          )}
                          data-dragging={drag?.id === cell.column.id || undefined}
                          // An editable cell is a tab stop of its own — the only focus model this
                          // grid has — and gives up the stop while the editor inside it holds one.
                          data-editable={canEdit || undefined}
                          data-editing={isEditing || undefined}
                          data-invalid={(isEditing && editInvalid) || undefined}
                          data-row-id={canEdit ? row.id : undefined}
                          data-column-id={canEdit ? cell.column.id : undefined}
                          tabIndex={canEdit ? (isEditing ? -1 : 0) : undefined}
                          aria-describedby={
                            canEdit && !isEditing
                              ? editHintId
                              : isEditing && editInvalid
                                ? errorId
                                : undefined
                          }
                          onMouseDown={
                            canEdit
                              ? (event) => {
                                  // A click picks the cell out, which is the highlight rather
                                  // than the editor: pointing at a cell should not commit anyone
                                  // to changing it. Done by hand rather than left to the browser
                                  // because not every one of them focuses what is clicked, and a
                                  // click that landed on something focusable inside the cell —
                                  // a link, a button in a cell renderer — belongs to that thing.
                                  const target = event.target as HTMLElement;
                                  if (
                                    target.closest(EDITABLE_CELL_FOCUS_STEALERS) !==
                                    event.currentTarget
                                  ) {
                                    return;
                                  }
                                  event.currentTarget.focus();
                                }
                              : undefined
                          }
                          onDoubleClick={canEdit ? () => startEdit(cell) : undefined}
                          onKeyDown={
                            canEdit
                              ? (event) => {
                                  // Only a key press aimed at the cell itself opens it; one on
                                  // the way up from something inside — a link, a button in a
                                  // custom renderer — belongs to whatever it came from.
                                  if (event.target !== event.currentTarget) return;
                                  if (isEditing) return;
                                  if (event.key === 'Enter' || event.key === 'F2') {
                                    event.preventDefault();
                                    // A row's own click handler is not what Enter on a cell means.
                                    event.stopPropagation();
                                    startEdit(cell);
                                    return;
                                  }
                                  if (isPrintableKey(event)) {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    startEdit(cell, event.key);
                                  }
                                }
                              : undefined
                          }
                        >
                          {isEditing ? (
                            <>
                              {/* The cell's own content, left in place but out of sight, so the
                                  column stays exactly the width it was: the editor is lifted out
                                  of the flow and has no say in how wide the column should be. */}
                              <span className={styles['DataGrid-CellGhost']} aria-hidden="true">
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </span>
                              <CellEditor
                                cell={cell}
                                editor={meta?.editor}
                                validate={meta?.validate}
                                typed={typedKey.current}
                                labelId={headerLabelIds.get(cell.column.id)}
                                errorId={errorId}
                                onAnnounce={setAnnouncement}
                                onInvalidChange={setEditInvalid}
                                onClose={(result, after) => closeEdit(cell, result, after)}
                              />
                            </>
                          ) : (
                            flexRender(cell.column.columnDef.cell, cell.getContext())
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  {isExpanded ? (
                    <tr
                      id={detailId}
                      className={styles['DataGrid-DetailRow']}
                      // The panel goes wherever its row goes, so it fades with it and is never
                      // itself the thing being carried.
                      data-dragging={isDragging || undefined}
                      data-drop={dropEdge === 'after' ? 'after' : undefined}
                      onDragOver={
                        canDragRows
                          ? (event) => {
                              if (!rowDrag) return;
                              event.preventDefault();
                              event.dataTransfer.dropEffect = 'move';
                              // The panel hangs below its row, so every part of it means the one
                              // thing: after that row.
                              setRowDrag((prev) =>
                                prev && (prev.overId !== row.id || !prev.after)
                                  ? { ...prev, overId: row.id, after: true }
                                  : prev,
                              );
                            }
                          : undefined
                      }
                      onDrop={
                        canDragRows
                          ? (event) => {
                              event.preventDefault();
                              if (rowDrag)
                                moveRowToGap(rowDrag.id, visibleRowIds.indexOf(row.id) + 1, false);
                              setRowDrag(undefined);
                            }
                          : undefined
                      }
                    >
                      <td className={styles['DataGrid-DetailCell']} colSpan={columnCount}>
                        {renderExpanded(row)}
                      </td>
                    </tr>
                  ) : null}
                </React.Fragment>
              );
            })
          )}
        </tbody>
      </table>
      {editableGrid ? (
        // Said once for the grid and pointed at by every editable cell, rather than repeated into
        // each one's own name.
        <span id={editHintId} className={styles['DataGrid-SrOnly']}>
          {editCellHint}
        </span>
      ) : null}
      {reorderableColumns || reorderableRows || editableGrid ? (
        <div className={styles['DataGrid-SrOnly']} role="status" aria-live="polite">
          {announcement}
        </div>
      ) : null}
    </div>
  );
}

DataGrid.displayName = 'DataGrid';
