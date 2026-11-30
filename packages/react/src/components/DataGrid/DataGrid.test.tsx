import * as React from 'react';
import { createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ColumnDef, Row, SortingState } from '@tanstack/react-table';
import { DataGrid } from './DataGrid';
import type { DataGridCellChange, DataGridEditorProps } from './CellEditor';

interface Person {
  id: number;
  name: string;
  age: number;
}

const data: Person[] = [
  { id: 1, name: 'Alice', age: 30 },
  { id: 2, name: 'Bob', age: 25 },
];

/** Four rows, for the ranges a shift-click covers. */
const people: Person[] = [
  { id: 1, name: 'Alice', age: 30 },
  { id: 2, name: 'Bob', age: 25 },
  { id: 3, name: 'Carol', age: 41 },
  { id: 4, name: 'Dan', age: 36 },
];

const byId = (row: Person) => String(row.id);

/** The row checkboxes, in the order they are on screen. The header's is not among them. */
function rowCheckboxes(): HTMLElement[] {
  return screen.getAllByRole('checkbox', { name: 'Select row' });
}

function checkedNames(): string[] {
  return screen
    .getAllByRole('row')
    .slice(1)
    .filter((row) => row.querySelector('[role="checkbox"][aria-checked="true"]'))
    .map((row) => row.querySelectorAll('td')[1].textContent ?? '');
}

/** The names in the body, top to bottom — the only way to see what a sort did. */
function renderedNames(): string[] {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.querySelectorAll('td')[0].textContent ?? '');
}

const columns: ColumnDef<Person, unknown>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age' },
];

/** Three columns, so a column can be moved without immediately hitting an end. */
const orderedColumns: ColumnDef<Person, unknown>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age' },
  { accessorKey: 'id', header: 'Id' },
];

/** The column headers, left to right. Read off the label, which the grip's name is not part of. */
function headerNames(): string[] {
  return Array.from(document.querySelectorAll('th .DataGrid-HeaderLabel')).map(
    (label) => label.textContent ?? '',
  );
}

/** The first row's cells, left to right, which follow the column order. */
function firstRowCells(): string[] {
  return Array.from(screen.getAllByRole('row')[1].querySelectorAll('td')).map(
    (cell) => cell.textContent ?? '',
  );
}

interface Staff {
  id: number;
  name: string;
  age: number;
  role: string;
}

const staff: Staff[] = [
  { id: 1, name: 'Alice', age: 30, role: 'admin' },
  { id: 2, name: 'Bob', age: 25, role: 'viewer' },
];

const roleOptions = [
  { value: 'admin', label: 'Admin' },
  { value: 'viewer', label: 'Viewer' },
];

/** A text column, a number column and a select column — one of each built-in editor. */
const editableColumns: ColumnDef<Staff, unknown>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  {
    accessorKey: 'age',
    header: 'Age',
    meta: { editable: true, editor: { type: 'number', min: 0, max: 120 } },
  },
  {
    accessorKey: 'role',
    header: 'Role',
    meta: { editable: true, editor: { type: 'select', options: roleOptions } },
  },
];

/** Just the name column, for the cases that only need one editor in the grid. */
const nameOnlyColumns: ColumnDef<Staff, unknown>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { accessorKey: 'age', header: 'Age' },
];

const staffId = (row: Staff) => String(row.id);

/** The cells that can be opened, in the order the grid tabs through them. */
function editableCells(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('td[data-editable]'));
}

/** The cell content left in place, out of sight, while an editor is open over it. */
function cellGhost(): HTMLElement | null {
  return document.querySelector('.DataGrid-CellGhost');
}

/** The cell at a row and column, whether or not it can be edited. */
function cellAt(rowIndex: number, columnIndex: number): HTMLElement {
  return screen.getAllByRole('row')[rowIndex + 1].querySelectorAll('td')[columnIndex];
}

/**
 * A grid that actually writes what it is told, which is the only way to see that a commit
 * reached the caller and came back as the cell's new text.
 */
function EditableGrid({
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof DataGrid<Staff>>, 'data' | 'columns'> & {
  columns?: ColumnDef<Staff, unknown>[];
  onChange?: (change: DataGridCellChange<Staff>) => void;
}) {
  const [rows, setRows] = React.useState(staff);
  const { columns: given, ...rest } = props;

  return (
    <DataGrid
      data={rows}
      columns={given ?? editableColumns}
      getRowId={staffId}
      onCellValueChange={(change) => {
        onChange?.(change);
        setRows((current) =>
          current.map((row) =>
            String(row.id) === change.rowId ? { ...row, [change.columnId]: change.value } : row,
          ),
        );
      }}
      {...rest}
    />
  );
}

/** The reorder grips, one per column, left to right. */
function grips(): HTMLElement[] {
  return screen.getAllByRole('button', { name: /^Reorder/ });
}

const dragData = () => ({
  effectAllowed: '',
  dropEffect: '',
  setData: vi.fn(),
  getData: vi.fn(),
  setDragImage: vi.fn(),
});

/**
 * Nothing is laid out in jsdom, so a header is lent a box for the pointer to be measured against:
 * 100px wide starting at x=100, which puts its midpoint at 150.
 */
function giveBox(element: HTMLElement) {
  element.getBoundingClientRect = () =>
    ({ left: 100, right: 200, width: 100, top: 0, bottom: 0, height: 0, x: 100, y: 0 }) as DOMRect;
}

/**
 * A drag event over a header at a given x. jsdom drops `clientX` from a synthetic drag event's
 * init, so it is put on the event itself rather than passed to `fireEvent`.
 */
function fireDrag(
  type: 'dragOver' | 'drop',
  target: HTMLElement,
  dataTransfer: object,
  clientX: number,
) {
  const event = createEvent[type](target, { dataTransfer });
  Object.defineProperty(event, 'clientX', { value: clientX });
  fireEvent(target, event);
}

/** A drag of one header onto another, let go over the half of it named by `side`. */
function dragColumn(source: HTMLElement, target: HTMLElement, side: 'leading' | 'trailing') {
  const dataTransfer = dragData();
  giveBox(target);
  const clientX = side === 'trailing' ? 180 : 120;
  fireEvent.dragStart(source, { dataTransfer });
  fireDrag('dragOver', target, dataTransfer, clientX);
  fireDrag('drop', target, dataTransfer, clientX);
  fireEvent.dragEnd(source);
}

/** The chevrons down the side, one per expandable row, top to bottom. */
function expandToggles(): HTMLElement[] {
  return screen.getAllByRole('button', { name: /^Expand/ });
}

/** The panels currently open, top to bottom. Each is the one cell that spans the whole grid. */
function openPanels(): HTMLElement[] {
  return screen.queryAllByText(/^Detail for /);
}

function openPanelNames(): string[] {
  return openPanels().map((panel) => (panel.textContent ?? '').replace('Detail for ', ''));
}

/** What a row opens onto, for the grids below. */
const renderPerson = (row: Row<Person>) => `Detail for ${row.original.name}`;

/** The resize handles, one per column, left to right. */
function resizeHandles(): HTMLElement[] {
  return screen.getAllByRole('separator');
}

/** The width the grid has laid a column out at, read off its `<col>`. */
function columnWidths(): string[] {
  return Array.from(document.querySelectorAll('col')).map((col) => col.style.width);
}

/** Drags a handle sideways by `delta` pixels, as a pointer would. */
function drag(handle: HTMLElement, delta: number) {
  fireEvent.mouseDown(handle, { clientX: 0 });
  fireEvent.mouseMove(document, { clientX: delta });
  fireEvent.mouseUp(document, { clientX: delta });
}

/** The reorder grips down the side, one per row, top to bottom. */
function rowGrips(): HTMLElement[] {
  return screen.getAllByRole('button', { name: 'Reorder row' });
}

/** The leading cell of a row, whichever gutters the grid has put in front of the data. */
const FIRST_DATA_CELL =
  'td:not(.DataGrid-HandleCell):not(.DataGrid-SelectCell):not(.DataGrid-ExpandCell)';

/** The names in the body, top to bottom — the only way to see what a move did. */
function namesInOrder(): string[] {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.querySelector(FIRST_DATA_CELL)?.textContent ?? '');
}

function checkedNamesInOrder(): string[] {
  return screen
    .getAllByRole('row')
    .slice(1)
    .filter((row) => row.querySelector('[role="checkbox"][aria-checked="true"]'))
    .map((row) => row.querySelector(FIRST_DATA_CELL)?.textContent ?? '');
}

/** As `giveBox`, for a row: 40px tall from y=100, which puts its midpoint at 120. */
function giveRowBox(element: HTMLElement) {
  element.getBoundingClientRect = () =>
    ({
      left: 0,
      right: 100,
      width: 100,
      top: 100,
      bottom: 140,
      height: 40,
      x: 0,
      y: 100,
    }) as DOMRect;
}

/** As `fireDrag`, for a row, which is measured up and down rather than across. */
function fireRowDrag(
  type: 'dragOver' | 'drop',
  target: HTMLElement,
  dataTransfer: object,
  clientY: number,
) {
  const event = createEvent[type](target, { dataTransfer });
  Object.defineProperty(event, 'clientY', { value: clientY });
  fireEvent(target, event);
}

/** A drag of one row onto another, let go over the half of it named by `half`. */
function dragRow(grip: HTMLElement, target: HTMLElement, half: 'top' | 'bottom') {
  const dataTransfer = dragData();
  giveRowBox(target);
  const clientY = half === 'bottom' ? 135 : 105;
  fireEvent.dragStart(grip, { dataTransfer });
  fireRowDrag('dragOver', target, dataTransfer, clientY);
  fireRowDrag('drop', target, dataTransfer, clientY);
  fireEvent.dragEnd(grip);
}

describe('DataGrid', () => {
  it('renders column headers', () => {
    render(<DataGrid data={data} columns={columns} />);
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Age' })).toBeInTheDocument();
  });

  it('renders row data', () => {
    render(<DataGrid data={data} columns={columns} />);
    expect(screen.getByRole('cell', { name: 'Alice' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Bob' })).toBeInTheDocument();
  });

  it('applies custom className', () => {
    render(<DataGrid data={data} columns={columns} className="custom" data-testid="grid" />);
    expect(screen.getByTestId('grid')).toHaveClass('DataGrid', 'custom');
  });

  it('shows emptyText when data is empty', () => {
    render(<DataGrid data={[]} columns={columns} emptyText="Nothing here" />);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });

  it('defaults emptyText to "No data"', () => {
    render(<DataGrid data={[]} columns={columns} />);
    expect(screen.getByText('No data')).toBeInTheDocument();
  });

  it('shows loading state', () => {
    render(<DataGrid data={[]} columns={columns} loading />);
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('applies striped class', () => {
    render(<DataGrid data={data} columns={columns} striped data-testid="grid" />);
    expect(screen.getByTestId('grid')).toHaveClass('DataGrid_striped');
  });

  it('applies bordered class', () => {
    render(<DataGrid data={data} columns={columns} bordered data-testid="grid" />);
    expect(screen.getByTestId('grid')).toHaveClass('DataGrid_bordered');
  });

  it('calls onRowClick when a row is clicked', async () => {
    const handleRowClick = vi.fn();
    render(<DataGrid data={data} columns={columns} onRowClick={handleRowClick} />);
    await userEvent.click(screen.getByRole('cell', { name: 'Alice' }));
    expect(handleRowClick).toHaveBeenCalledTimes(1);
    expect(handleRowClick).toHaveBeenCalledWith(expect.objectContaining({ id: '0' }));
  });

  describe('sorting', () => {
    it('leaves headers as plain text when sortable is not set', () => {
      render(<DataGrid data={data} columns={columns} />);
      expect(screen.queryByRole('button', { name: /Name/ })).not.toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: 'Name' })).not.toHaveAttribute('aria-sort');
    });

    it('turns sortable headers into buttons reporting their sort state', () => {
      render(<DataGrid data={data} columns={columns} sortable />);
      expect(screen.getByRole('button', { name: /Name/ })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute(
        'aria-sort',
        'none',
      );
    });

    it('cycles a column through ascending, descending and back to the original order', async () => {
      render(<DataGrid data={data} columns={columns} sortable />);
      const header = screen.getByRole('button', { name: /Age/ });

      await userEvent.click(header);
      expect(renderedNames()).toEqual(['Bob', 'Alice']);
      expect(screen.getByRole('columnheader', { name: /Age/ })).toHaveAttribute(
        'aria-sort',
        'ascending',
      );

      await userEvent.click(header);
      expect(renderedNames()).toEqual(['Alice', 'Bob']);
      expect(screen.getByRole('columnheader', { name: /Age/ })).toHaveAttribute(
        'aria-sort',
        'descending',
      );

      await userEvent.click(header);
      expect(renderedNames()).toEqual(['Alice', 'Bob']);
      expect(screen.getByRole('columnheader', { name: /Age/ })).toHaveAttribute(
        'aria-sort',
        'none',
      );
    });

    it('sorts from the keyboard', async () => {
      render(<DataGrid data={data} columns={columns} sortable />);
      await userEvent.tab();
      await userEvent.keyboard('{Enter}');
      expect(renderedNames()).toEqual(['Alice', 'Bob']);
      expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute(
        'aria-sort',
        'ascending',
      );
    });

    it('starts from defaultSorting', () => {
      render(
        <DataGrid
          data={data}
          columns={columns}
          sortable
          defaultSorting={[{ id: 'age', desc: false }]}
        />,
      );
      expect(renderedNames()).toEqual(['Bob', 'Alice']);
    });

    it('lets a column opt out of sorting', () => {
      render(
        <DataGrid
          data={data}
          columns={[{ accessorKey: 'name', header: 'Name', enableSorting: false }, columns[1]]}
          sortable
        />,
      );
      expect(screen.queryByRole('button', { name: /Name/ })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Age/ })).toBeInTheDocument();
    });

    it('reports the new sort to onSortingChange', async () => {
      const handleSortingChange = vi.fn();
      render(
        <DataGrid data={data} columns={columns} sortable onSortingChange={handleSortingChange} />,
      );
      await userEvent.click(screen.getByRole('button', { name: /Age/ }));
      expect(handleSortingChange).toHaveBeenCalledWith([{ id: 'age', desc: false }]);
    });

    it('follows the sorting prop when controlled', async () => {
      const handleSortingChange = vi.fn();
      const sorting: SortingState = [{ id: 'age', desc: true }];
      render(
        <DataGrid
          data={data}
          columns={columns}
          sortable
          sorting={sorting}
          onSortingChange={handleSortingChange}
        />,
      );
      expect(renderedNames()).toEqual(['Alice', 'Bob']);

      // A controlled grid reports the toggle but does not reorder itself.
      await userEvent.click(screen.getByRole('button', { name: /Age/ }));
      expect(handleSortingChange).toHaveBeenCalledWith([]);
      expect(renderedNames()).toEqual(['Alice', 'Bob']);
    });

    it('leaves the rows in the given order when sorting is manual', async () => {
      const handleSortingChange = vi.fn();
      render(
        <DataGrid
          data={data}
          columns={columns}
          sortable
          manualSorting
          onSortingChange={handleSortingChange}
        />,
      );
      await userEvent.click(screen.getByRole('button', { name: /Age/ }));
      expect(handleSortingChange).toHaveBeenCalledWith([{ id: 'age', desc: false }]);
      expect(renderedNames()).toEqual(['Alice', 'Bob']);
    });

    it('numbers the columns once more than one is sorted', async () => {
      // One session, so the held Shift is still down when the second header is clicked.
      const user = userEvent.setup();
      render(<DataGrid data={data} columns={columns} sortable />);
      await user.click(screen.getByRole('button', { name: /Age/ }));
      expect(screen.getByRole('button', { name: /Age/ })).toHaveTextContent(/^Age$/);

      await user.keyboard('{Shift>}');
      await user.click(screen.getByRole('button', { name: /Name/ }));
      await user.keyboard('{/Shift}');
      expect(screen.getByRole('button', { name: /Age/ })).toHaveTextContent('1');
      expect(screen.getByRole('button', { name: /Name/ })).toHaveTextContent('2');
    });
  });

  it('activates a clickable row from the keyboard', async () => {
    const handleRowClick = vi.fn();
    render(<DataGrid data={data} columns={columns} onRowClick={handleRowClick} />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(handleRowClick).toHaveBeenCalledWith(expect.objectContaining({ id: '0' }));
  });

  describe('selection', () => {
    it('adds no checkbox column unless selectable is set', () => {
      render(<DataGrid data={data} columns={columns} />);
      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    });

    it('gives every row a checkbox, plus one in the header', () => {
      render(<DataGrid data={people} columns={columns} selectable />);
      expect(rowCheckboxes()).toHaveLength(4);
      expect(screen.getByRole('checkbox', { name: 'Select all rows' })).toBeInTheDocument();
    });

    it('selects and deselects a row', async () => {
      render(<DataGrid data={people} columns={columns} selectable getRowId={byId} />);
      await userEvent.click(rowCheckboxes()[1]);
      expect(checkedNames()).toEqual(['Bob']);

      await userEvent.click(rowCheckboxes()[1]);
      expect(checkedNames()).toEqual([]);
    });

    it('reports the selected ids and the rows behind them', async () => {
      const handleSelectionChange = vi.fn();
      render(
        <DataGrid
          data={people}
          columns={columns}
          selectable
          getRowId={byId}
          onSelectionChange={handleSelectionChange}
        />,
      );
      await userEvent.click(rowCheckboxes()[2]);
      expect(handleSelectionChange).toHaveBeenCalledWith(['3'], [people[2]]);
    });

    it('identifies rows by position without getRowId', async () => {
      const handleSelectionChange = vi.fn();
      render(
        <DataGrid
          data={people}
          columns={columns}
          selectable
          onSelectionChange={handleSelectionChange}
        />,
      );
      await userEvent.click(rowCheckboxes()[2]);
      expect(handleSelectionChange).toHaveBeenCalledWith(['2'], [people[2]]);
    });

    it('takes and clears every row from the header checkbox', async () => {
      render(<DataGrid data={people} columns={columns} selectable getRowId={byId} />);
      const all = screen.getByRole('checkbox', { name: 'Select all rows' });

      await userEvent.click(all);
      expect(checkedNames()).toEqual(['Alice', 'Bob', 'Carol', 'Dan']);
      expect(all).toHaveAttribute('aria-checked', 'true');

      await userEvent.click(all);
      expect(checkedNames()).toEqual([]);
    });

    it('shows the header checkbox as half-checked for a partial selection', async () => {
      render(<DataGrid data={people} columns={columns} selectable getRowId={byId} />);
      const all = screen.getByRole('checkbox', { name: 'Select all rows' });
      expect(all).toHaveAttribute('aria-checked', 'false');

      await userEvent.click(rowCheckboxes()[0]);
      expect(all).toHaveAttribute('aria-checked', 'mixed');
    });

    it('disables the header checkbox when there are no rows', () => {
      render(<DataGrid data={[]} columns={columns} selectable />);
      // The checkbox is a span carrying the role, so the state is on `aria-disabled`.
      expect(screen.getByRole('checkbox', { name: 'Select all rows' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('reaches every row between the last one toggled and a shift-clicked one', async () => {
      const user = userEvent.setup();
      render(<DataGrid data={people} columns={columns} selectable getRowId={byId} />);

      await user.click(rowCheckboxes()[0]);
      await user.keyboard('{Shift>}');
      await user.click(rowCheckboxes()[2]);
      await user.keyboard('{/Shift}');
      expect(checkedNames()).toEqual(['Alice', 'Bob', 'Carol']);
    });

    it('clears a shift-clicked range when the range is being unselected', async () => {
      const user = userEvent.setup();
      render(<DataGrid data={people} columns={columns} selectable getRowId={byId} />);

      await user.click(screen.getByRole('checkbox', { name: 'Select all rows' }));
      await user.click(rowCheckboxes()[3]);
      await user.keyboard('{Shift>}');
      await user.click(rowCheckboxes()[1]);
      await user.keyboard('{/Shift}');
      expect(checkedNames()).toEqual(['Alice']);
    });

    it('measures a shift-click range in the order the rows are on screen', async () => {
      const user = userEvent.setup();
      render(
        <DataGrid
          data={people}
          columns={columns}
          selectable
          getRowId={byId}
          sortable
          defaultSorting={[{ id: 'age', desc: false }]}
        />,
      );
      // Sorted by age the rows read Bob 25, Alice 30, Dan 36, Carol 41.
      await user.click(rowCheckboxes()[0]);
      await user.keyboard('{Shift>}');
      await user.click(rowCheckboxes()[1]);
      await user.keyboard('{/Shift}');
      expect(checkedNames()).toEqual(['Bob', 'Alice']);
    });

    it('starts from defaultSelection', () => {
      render(
        <DataGrid
          data={people}
          columns={columns}
          selectable
          getRowId={byId}
          defaultSelection={['2', '4']}
        />,
      );
      expect(checkedNames()).toEqual(['Bob', 'Dan']);
    });

    it('follows the selection prop when controlled', async () => {
      const handleSelectionChange = vi.fn();
      render(
        <DataGrid
          data={people}
          columns={columns}
          selectable
          getRowId={byId}
          selection={['1']}
          onSelectionChange={handleSelectionChange}
        />,
      );
      expect(checkedNames()).toEqual(['Alice']);

      // A controlled grid reports the toggle but does not select the row itself.
      await userEvent.click(rowCheckboxes()[1]);
      expect(handleSelectionChange).toHaveBeenCalledWith(['1', '2'], [people[0], people[1]]);
      expect(checkedNames()).toEqual(['Alice']);
    });

    it('does not open a row when its checkbox is clicked', async () => {
      const handleRowClick = vi.fn();
      render(
        <DataGrid
          data={people}
          columns={columns}
          selectable
          getRowId={byId}
          onRowClick={handleRowClick}
        />,
      );
      await userEvent.click(rowCheckboxes()[0]);
      expect(handleRowClick).not.toHaveBeenCalled();
      expect(checkedNames()).toEqual(['Alice']);

      await userEvent.click(screen.getByRole('cell', { name: 'Alice' }));
      expect(handleRowClick).toHaveBeenCalledTimes(1);
    });

    it('spans the selection column too on the empty and loading rows', () => {
      render(<DataGrid data={[]} columns={columns} selectable emptyText="Nothing" />);
      expect(screen.getByRole('cell')).toHaveAttribute('colspan', '3');
    });
  });

  describe('resizing', () => {
    it('adds no handles unless resizable is set', () => {
      render(<DataGrid data={data} columns={columns} />);
      expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    });

    it('gives every column a handle that reports the width it sits at', () => {
      render(<DataGrid data={data} columns={columns} resizable />);
      const handles = resizeHandles();
      expect(handles).toHaveLength(2);
      expect(handles[0]).toHaveAttribute('aria-orientation', 'vertical');
      expect(handles[0]).toHaveAttribute('aria-valuenow', '150');
    });

    it('lays the columns out from their sizes', () => {
      render(
        <DataGrid
          data={data}
          columns={[
            { accessorKey: 'name', header: 'Name', size: 200 },
            { accessorKey: 'age', header: 'Age', size: 100 },
          ]}
          resizable
        />,
      );
      expect(columnWidths()).toEqual(['200px', '100px']);
      // The table is as wide as its columns add up to, rather than as wide as it is allowed to be.
      expect(screen.getByRole('table')).toHaveStyle({ width: '300px' });
    });

    it('counts the selection column into the layout', () => {
      render(<DataGrid data={data} columns={columns} resizable selectable getRowId={byId} />);
      // One `col` per column plus the checkboxes', which is not one of the table's own.
      expect(columnWidths()).toEqual(['44px', '150px', '150px']);
      expect(resizeHandles()).toHaveLength(2);
    });

    it('widens a column when its handle is dragged out', () => {
      render(<DataGrid data={data} columns={columns} resizable />);
      drag(resizeHandles()[0], 60);
      expect(columnWidths()).toEqual(['210px', '150px']);
    });

    it('narrows a column when its handle is dragged back', () => {
      render(<DataGrid data={data} columns={columns} resizable />);
      drag(resizeHandles()[0], -50);
      expect(columnWidths()).toEqual(['100px', '150px']);
    });

    it('keeps a column between its own minimum and maximum', () => {
      render(
        <DataGrid
          data={data}
          columns={[
            { accessorKey: 'name', header: 'Name', minSize: 120, maxSize: 180 },
            columns[1],
          ]}
          resizable
        />,
      );
      drag(resizeHandles()[0], 400);
      expect(columnWidths()[0]).toBe('180px');

      drag(resizeHandles()[0], -400);
      expect(columnWidths()[0]).toBe('120px');
    });

    it('resizes from the keyboard, by more with shift held', async () => {
      const user = userEvent.setup();
      render(<DataGrid data={data} columns={columns} resizable />);
      const handle = resizeHandles()[0];
      handle.focus();

      await user.keyboard('{ArrowRight}');
      expect(columnWidths()[0]).toBe('160px');

      await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
      expect(columnWidths()[0]).toBe('210px');

      await user.keyboard('{ArrowLeft}');
      expect(columnWidths()[0]).toBe('200px');
      expect(resizeHandles()[0]).toHaveAttribute('aria-valuenow', '200');
    });

    it('does not take a column past its bounds from the keyboard either', async () => {
      const user = userEvent.setup();
      render(
        <DataGrid
          data={data}
          columns={[
            { accessorKey: 'name', header: 'Name', minSize: 145, maxSize: 155 },
            columns[1],
          ]}
          resizable
        />,
      );
      resizeHandles()[0].focus();

      await user.keyboard('{Shift>}{ArrowRight}{ArrowRight}{/Shift}');
      expect(columnWidths()[0]).toBe('155px');

      await user.keyboard('{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}');
      expect(columnWidths()[0]).toBe('145px');
    });

    it('puts a column back to its given size on a double click', () => {
      render(<DataGrid data={data} columns={columns} resizable />);
      drag(resizeHandles()[0], 60);
      expect(columnWidths()[0]).toBe('210px');

      fireEvent.doubleClick(resizeHandles()[0]);
      expect(columnWidths()[0]).toBe('150px');
    });

    it('starts from defaultColumnSizing', () => {
      render(
        <DataGrid data={data} columns={columns} resizable defaultColumnSizing={{ name: 240 }} />,
      );
      expect(columnWidths()).toEqual(['240px', '150px']);
    });

    it('reports the new widths to onColumnSizingChange', () => {
      const handleColumnSizingChange = vi.fn();
      render(
        <DataGrid
          data={data}
          columns={columns}
          resizable
          onColumnSizingChange={handleColumnSizingChange}
        />,
      );
      drag(resizeHandles()[0], 60);
      expect(handleColumnSizingChange).toHaveBeenLastCalledWith({ name: 210 });
    });

    it('follows the columnSizing prop when controlled', () => {
      const handleColumnSizingChange = vi.fn();
      render(
        <DataGrid
          data={data}
          columns={columns}
          resizable
          columnSizing={{ name: 260 }}
          onColumnSizingChange={handleColumnSizingChange}
        />,
      );
      expect(columnWidths()[0]).toBe('260px');

      // A controlled grid reports the drag but does not lay itself out again.
      drag(resizeHandles()[0], 40);
      expect(handleColumnSizingChange).toHaveBeenCalledWith({ name: 300 });
      expect(columnWidths()[0]).toBe('260px');
    });

    it('lets a column opt out of resizing', () => {
      render(
        <DataGrid
          data={data}
          columns={[{ accessorKey: 'name', header: 'Name', enableResizing: false }, columns[1]]}
          resizable
        />,
      );
      expect(resizeHandles()).toHaveLength(1);
    });

    it('names the handles through resizeColumnLabel', () => {
      render(
        <DataGrid
          data={data}
          columns={columns}
          resizable
          resizeColumnLabel={(header) => `Resize ${header.column.id}`}
        />,
      );
      expect(screen.getByRole('separator', { name: 'Resize name' })).toBeInTheDocument();
    });

    it('leaves the resize handles in step with a reordered column', () => {
      render(
        <DataGrid
          data={data}
          columns={[
            { accessorKey: 'name', header: 'Name', size: 200 },
            { accessorKey: 'age', header: 'Age', size: 100 },
          ]}
          resizable
          reorderableColumns
        />,
      );
      expect(columnWidths()).toEqual(['200px', '100px']);

      grips()[0].focus();
      fireEvent.keyDown(grips()[0], { key: 'ArrowRight' });
      expect(headerNames()).toEqual(['Age', 'Name']);
      expect(columnWidths()).toEqual(['100px', '200px']);
    });

    it('does not sort the column a handle belongs to when it is dragged', () => {
      const handleSortingChange = vi.fn();
      render(
        <DataGrid
          data={data}
          columns={columns}
          resizable
          sortable
          onSortingChange={handleSortingChange}
        />,
      );
      drag(resizeHandles()[0], 60);
      expect(handleSortingChange).not.toHaveBeenCalled();
      expect(renderedNames()).toEqual(['Alice', 'Bob']);
    });
  });

  describe('reordering', () => {
    it('adds no grips unless reorderableColumns is set', () => {
      render(<DataGrid data={data} columns={orderedColumns} />);
      expect(screen.queryByRole('button', { name: /^Reorder/ })).not.toBeInTheDocument();
    });

    it('gives every column a grip', () => {
      render(<DataGrid data={data} columns={orderedColumns} reorderableColumns />);
      expect(grips()).toHaveLength(3);
      expect(headerNames()).toEqual(['Name', 'Age', 'Id']);
    });

    it('moves a column one place with the arrow keys', () => {
      render(<DataGrid data={data} columns={orderedColumns} reorderableColumns />);
      fireEvent.keyDown(grips()[0], { key: 'ArrowRight' });
      expect(headerNames()).toEqual(['Age', 'Name', 'Id']);

      // The grip travelled with its column, so the second one is now the one just moved.
      fireEvent.keyDown(grips()[1], { key: 'ArrowLeft' });
      expect(headerNames()).toEqual(['Name', 'Age', 'Id']);
    });

    it('sends a column to either end with home and end', () => {
      render(<DataGrid data={data} columns={orderedColumns} reorderableColumns />);
      fireEvent.keyDown(grips()[0], { key: 'End' });
      expect(headerNames()).toEqual(['Age', 'Id', 'Name']);

      fireEvent.keyDown(grips()[2], { key: 'Home' });
      expect(headerNames()).toEqual(['Name', 'Age', 'Id']);
    });

    it('holds a column at the end it has reached', () => {
      render(<DataGrid data={data} columns={orderedColumns} reorderableColumns />);
      fireEvent.keyDown(grips()[0], { key: 'ArrowLeft' });
      expect(headerNames()).toEqual(['Name', 'Age', 'Id']);

      fireEvent.keyDown(grips()[2], { key: 'ArrowRight' });
      expect(headerNames()).toEqual(['Name', 'Age', 'Id']);
    });

    it('says where a column landed', () => {
      render(<DataGrid data={data} columns={orderedColumns} reorderableColumns />);
      fireEvent.keyDown(grips()[0], { key: 'End' });
      expect(screen.getByRole('status')).toHaveTextContent('Column moved to position 3 of 3');
    });

    it('takes the cells along with the column', () => {
      render(<DataGrid data={data} columns={orderedColumns} reorderableColumns />);
      expect(firstRowCells()).toEqual(['Alice', '30', '1']);

      fireEvent.keyDown(grips()[0], { key: 'End' });
      expect(firstRowCells()).toEqual(['30', '1', 'Alice']);
    });

    it('drops a column after the header it was let go over the trailing half of', () => {
      render(<DataGrid data={data} columns={orderedColumns} reorderableColumns />);
      const headers = screen.getAllByRole('columnheader');
      dragColumn(grips()[0], headers[1], 'trailing');
      expect(headerNames()).toEqual(['Age', 'Name', 'Id']);
    });

    it('drops a column before the header it was let go over the leading half of', () => {
      render(<DataGrid data={data} columns={orderedColumns} reorderableColumns />);
      const headers = screen.getAllByRole('columnheader');
      dragColumn(grips()[2], headers[1], 'leading');
      expect(headerNames()).toEqual(['Name', 'Id', 'Age']);
    });

    it('marks the carried column and the edge it would land against', () => {
      render(<DataGrid data={data} columns={orderedColumns} reorderableColumns />);
      const headers = screen.getAllByRole('columnheader');
      const dataTransfer = dragData();
      headers.forEach(giveBox);

      fireEvent.dragStart(grips()[0], { dataTransfer });
      fireDrag('dragOver', headers[2], dataTransfer, 180);
      expect(headers[0]).toHaveAttribute('data-dragging', 'true');
      expect(headers[2]).toHaveAttribute('data-drop', 'after');

      // The same header, the other half of it: the line swaps sides.
      fireDrag('dragOver', headers[2], dataTransfer, 120);
      expect(headers[2]).toHaveAttribute('data-drop', 'before');

      // Nothing to show against the column being carried: dropping there changes nothing.
      fireDrag('dragOver', headers[0], dataTransfer, 180);
      expect(headers[0]).not.toHaveAttribute('data-drop');

      fireEvent.dragEnd(grips()[0]);
      expect(headers[0]).not.toHaveAttribute('data-dragging');
    });

    it('starts from defaultColumnOrder', () => {
      render(
        <DataGrid
          data={data}
          columns={orderedColumns}
          reorderableColumns
          defaultColumnOrder={['id', 'name', 'age']}
        />,
      );
      expect(headerNames()).toEqual(['Id', 'Name', 'Age']);
    });

    it('reports the new order to onColumnOrderChange', () => {
      const handleColumnOrderChange = vi.fn();
      render(
        <DataGrid
          data={data}
          columns={orderedColumns}
          reorderableColumns
          onColumnOrderChange={handleColumnOrderChange}
        />,
      );
      fireEvent.keyDown(grips()[0], { key: 'ArrowRight' });
      expect(handleColumnOrderChange).toHaveBeenCalledWith(['age', 'name', 'id']);
    });

    it('follows the columnOrder prop when controlled', () => {
      const handleColumnOrderChange = vi.fn();
      render(
        <DataGrid
          data={data}
          columns={orderedColumns}
          reorderableColumns
          columnOrder={['age', 'id', 'name']}
          onColumnOrderChange={handleColumnOrderChange}
        />,
      );
      expect(headerNames()).toEqual(['Age', 'Id', 'Name']);

      // A controlled grid reports the move but does not rearrange itself.
      fireEvent.keyDown(grips()[0], { key: 'ArrowRight' });
      expect(handleColumnOrderChange).toHaveBeenCalledWith(['id', 'age', 'name']);
      expect(headerNames()).toEqual(['Age', 'Id', 'Name']);
    });

    it('names the grips through reorderColumnLabel', () => {
      render(
        <DataGrid
          data={data}
          columns={orderedColumns}
          reorderableColumns
          reorderColumnLabel={(header) => `Reorder ${header.column.id}`}
        />,
      );
      expect(screen.getByRole('button', { name: 'Reorder age' })).toBeInTheDocument();
    });

    it('carries the same picture of the column whichever part of the header started the drag', () => {
      render(
        <DataGrid data={data} columns={orderedColumns} reorderableColumns resizable sortable />,
      );
      const header = screen.getAllByRole('columnheader')[0];
      giveBox(header);

      const images = ['grip', 'header'].map((source) => {
        const dataTransfer = dragData();
        const from = source === 'grip' ? grips()[0] : screen.getByRole('button', { name: /Name/ });
        fireEvent.dragStart(from, { dataTransfer });
        const [image] = dataTransfer.setDragImage.mock.calls[0];
        // Taken while the drag is live: the copy is in the document for the browser to photograph.
        expect(document.body.contains(image)).toBe(true);
        const html = image.outerHTML;
        fireEvent.dragEnd(from);
        return html;
      });

      expect(images[0]).toEqual(images[1]);
      // The header itself, without the controls that work it.
      expect(images[0]).toContain('Name');
      expect(images[0]).not.toContain('Reorder column');
      expect(images[0]).not.toContain('Resize column');
      // And only the column being carried, not the ones beside it.
      expect(images[0]).not.toContain('Age');
    });

    it('takes the picture from a copy, so the faded original cannot fade it too', () => {
      render(<DataGrid data={data} columns={orderedColumns} reorderableColumns />);
      const header = screen.getAllByRole('columnheader')[0];
      const dataTransfer = dragData();
      fireEvent.dragStart(grips()[0], { dataTransfer });

      const [image] = dataTransfer.setDragImage.mock.calls[0];
      // The original is marked for fading the moment the drag starts; the copy never is.
      expect(header).toHaveAttribute('data-dragging', 'true');
      expect(image.outerHTML).not.toContain('data-dragging');
      expect(image.contains(header)).toBe(false);

      // And the copy goes when the drag does, rather than being left in the page.
      fireEvent.dragEnd(grips()[0]);
      expect(document.body.contains(image)).toBe(false);
    });

    it('clears the copy away once the drag is under way', async () => {
      render(<DataGrid data={data} columns={orderedColumns} reorderableColumns />);
      const dataTransfer = dragData();
      fireEvent.dragStart(grips()[0], { dataTransfer });
      const [image] = dataTransfer.setDragImage.mock.calls[0];

      await waitFor(() => expect(document.body.contains(image)).toBe(false));
    });

    it('names a column after its header, not after the controls inside it', () => {
      render(
        <DataGrid data={data} columns={orderedColumns} reorderableColumns resizable sortable />,
      );
      // Without this the column announces itself as "Reorder column Name Resize column".
      expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: 'Age' })).toBeInTheDocument();
    });

    it('keeps a sort on the column it belongs to when the columns are rearranged', () => {
      render(<DataGrid data={data} columns={orderedColumns} reorderableColumns sortable />);
      fireEvent.click(screen.getByRole('button', { name: /Age/ }));
      expect(renderedNames()).toEqual(['Bob', 'Alice']);

      fireEvent.keyDown(grips()[1], { key: 'Home' });
      expect(headerNames()).toEqual(['Age', 'Name', 'Id']);
      expect(screen.getByRole('columnheader', { name: /Age/ })).toHaveAttribute(
        'aria-sort',
        'ascending',
      );
      expect(firstRowCells()).toEqual(['25', 'Bob', '2']);
    });
  });
  describe('row reordering', () => {
    it('leaves the rows alone until it is asked for', () => {
      render(<DataGrid data={people} columns={columns} />);
      expect(screen.queryByRole('button', { name: 'Reorder row' })).not.toBeInTheDocument();
      // No gutter either: the rows are exactly as wide in cells as the columns asked for.
      expect(screen.getAllByRole('cell')).toHaveLength(people.length * columns.length);
    });

    it('gives every row a grip', () => {
      render(<DataGrid data={people} columns={columns} reorderableRows getRowId={byId} />);
      expect(rowGrips()).toHaveLength(people.length);
    });

    it('moves a row down one with the down arrow, and back up with the up arrow', () => {
      render(<DataGrid data={people} columns={columns} reorderableRows getRowId={byId} />);
      fireEvent.keyDown(rowGrips()[0], { key: 'ArrowDown' });
      expect(namesInOrder()).toEqual(['Bob', 'Alice', 'Carol', 'Dan']);

      fireEvent.keyDown(rowGrips()[1], { key: 'ArrowUp' });
      expect(namesInOrder()).toEqual(['Alice', 'Bob', 'Carol', 'Dan']);
    });

    it('sends a row to either end with home and end', () => {
      render(<DataGrid data={people} columns={columns} reorderableRows getRowId={byId} />);
      fireEvent.keyDown(rowGrips()[2], { key: 'Home' });
      expect(namesInOrder()).toEqual(['Carol', 'Alice', 'Bob', 'Dan']);

      fireEvent.keyDown(rowGrips()[0], { key: 'End' });
      expect(namesInOrder()).toEqual(['Alice', 'Bob', 'Dan', 'Carol']);
    });

    it('holds a row at the end it has already reached', () => {
      render(<DataGrid data={people} columns={columns} reorderableRows getRowId={byId} />);
      fireEvent.keyDown(rowGrips()[0], { key: 'ArrowUp' });
      expect(namesInOrder()).toEqual(['Alice', 'Bob', 'Carol', 'Dan']);
    });

    it('says where a row has landed, even when it had nowhere to go', () => {
      render(<DataGrid data={people} columns={columns} reorderableRows getRowId={byId} />);
      const live = screen.getByRole('status');

      fireEvent.keyDown(rowGrips()[0], { key: 'End' });
      expect(live).toHaveTextContent('Row moved to position 4 of 4');

      fireEvent.keyDown(rowGrips()[3], { key: 'ArrowDown' });
      expect(live).toHaveTextContent('Row moved to position 4 of 4');
    });

    it('drops a row below the one it was let go over the bottom of', () => {
      render(<DataGrid data={people} columns={columns} reorderableRows getRowId={byId} />);
      const rows = screen.getAllByRole('row');
      dragRow(rowGrips()[0], rows[3], 'bottom');
      expect(namesInOrder()).toEqual(['Bob', 'Carol', 'Alice', 'Dan']);
    });

    it('drops a row above the one it was let go over the top of', () => {
      render(<DataGrid data={people} columns={columns} reorderableRows getRowId={byId} />);
      const rows = screen.getAllByRole('row');
      dragRow(rowGrips()[3], rows[2], 'top');
      expect(namesInOrder()).toEqual(['Alice', 'Dan', 'Bob', 'Carol']);
    });

    it('leaves the order alone when a row is dropped back on itself', () => {
      const onRowOrderChange = vi.fn();
      render(
        <DataGrid
          data={people}
          columns={columns}
          reorderableRows
          getRowId={byId}
          onRowOrderChange={onRowOrderChange}
        />,
      );
      const rows = screen.getAllByRole('row');
      dragRow(rowGrips()[1], rows[2], 'top');
      expect(namesInOrder()).toEqual(['Alice', 'Bob', 'Carol', 'Dan']);
      expect(onRowOrderChange).not.toHaveBeenCalled();
    });

    it('marks the row in the air and the edge it would land against', () => {
      render(<DataGrid data={people} columns={columns} reorderableRows getRowId={byId} />);
      const rows = screen.getAllByRole('row');
      const dataTransfer = dragData();
      giveRowBox(rows[3]);

      fireEvent.dragStart(rowGrips()[0], { dataTransfer });
      expect(rows[1]).toHaveAttribute('data-dragging');

      fireRowDrag('dragOver', rows[3], dataTransfer, 135);
      expect(rows[3]).toHaveAttribute('data-drop', 'after');

      fireRowDrag('dragOver', rows[3], dataTransfer, 105);
      expect(rows[3]).toHaveAttribute('data-drop', 'before');

      // The row being carried is never its own target: dropping there would change nothing.
      fireRowDrag('dragOver', rows[1], dataTransfer, 105);
      expect(rows[1]).not.toHaveAttribute('data-drop');

      fireEvent.dragEnd(rowGrips()[0]);
      expect(rows[1]).not.toHaveAttribute('data-dragging');
    });

    it('carries a picture of the whole row, without the grip that picked it up', async () => {
      render(<DataGrid data={people} columns={columns} reorderableRows getRowId={byId} />);
      const dataTransfer = dragData();
      fireEvent.dragStart(rowGrips()[0], { dataTransfer });

      const image = dataTransfer.setDragImage.mock.calls[0][0] as HTMLElement;
      expect(image.textContent).toBe('Alice30');
      expect(image.outerHTML).not.toContain('data-control');
      expect(image.outerHTML).not.toContain('data-dragging');
      // Carried on the copy rather than left to its surroundings, where a striped row would be
      // striped by being the only row there is.
      expect(image.outerHTML).toContain('background-color');

      fireEvent.dragEnd(rowGrips()[0]);
      await waitFor(() => expect(document.body.contains(image)).toBe(false));
    });

    it('starts from defaultRowOrder and keeps its own from there', () => {
      render(
        <DataGrid
          data={people}
          columns={columns}
          reorderableRows
          getRowId={byId}
          defaultRowOrder={['3', '1', '2', '4']}
        />,
      );
      expect(namesInOrder()).toEqual(['Carol', 'Alice', 'Bob', 'Dan']);

      fireEvent.keyDown(rowGrips()[0], { key: 'End' });
      expect(namesInOrder()).toEqual(['Alice', 'Bob', 'Dan', 'Carol']);
    });

    it('reports every row in its new order, with the rows themselves', () => {
      const onRowOrderChange = vi.fn();
      render(
        <DataGrid
          data={people}
          columns={columns}
          reorderableRows
          getRowId={byId}
          onRowOrderChange={onRowOrderChange}
        />,
      );
      fireEvent.keyDown(rowGrips()[0], { key: 'ArrowDown' });

      expect(onRowOrderChange).toHaveBeenCalledWith(
        ['2', '1', '3', '4'],
        [people[1], people[0], people[2], people[3]],
      );
    });

    it('stays where the caller put it when the order is controlled', () => {
      const onRowOrderChange = vi.fn();
      render(
        <DataGrid
          data={people}
          columns={columns}
          reorderableRows
          getRowId={byId}
          rowOrder={['4', '3', '2', '1']}
          onRowOrderChange={onRowOrderChange}
        />,
      );
      expect(namesInOrder()).toEqual(['Dan', 'Carol', 'Bob', 'Alice']);

      fireEvent.keyDown(rowGrips()[0], { key: 'ArrowDown' });
      expect(onRowOrderChange).toHaveBeenCalledWith(
        ['3', '4', '2', '1'],
        [people[2], people[3], people[1], people[0]],
      );
      expect(namesInOrder()).toEqual(['Dan', 'Carol', 'Bob', 'Alice']);
    });

    it('puts rows the order says nothing about after the ones it names', () => {
      const erin: Person = { id: 5, name: 'Erin', age: 22 };
      const { rerender } = render(
        <DataGrid
          data={people}
          columns={columns}
          reorderableRows
          getRowId={byId}
          rowOrder={['4', '3', '2', '1']}
        />,
      );
      rerender(
        <DataGrid
          data={[erin, ...people]}
          columns={columns}
          reorderableRows
          getRowId={byId}
          rowOrder={['4', '3', '2', '1']}
        />,
      );
      expect(namesInOrder()).toEqual(['Dan', 'Carol', 'Bob', 'Alice', 'Erin']);
    });

    it('names a grip after its row', () => {
      render(
        <DataGrid
          data={people}
          columns={columns}
          reorderableRows
          getRowId={byId}
          reorderRowLabel={(row) => `Reorder ${row.original.name}`}
        />,
      );
      expect(screen.getByRole('button', { name: 'Reorder Carol' })).toBeInTheDocument();
    });

    it('keeps a selection on the row it belongs to across a move', () => {
      render(
        <DataGrid data={people} columns={columns} reorderableRows selectable getRowId={byId} />,
      );
      fireEvent.click(rowCheckboxes()[1]);
      expect(checkedNamesInOrder()).toEqual(['Bob']);

      fireEvent.keyDown(rowGrips()[1], { key: 'End' });
      expect(namesInOrder()).toEqual(['Alice', 'Carol', 'Dan', 'Bob']);
      expect(checkedNamesInOrder()).toEqual(['Bob']);
    });

    it('keeps a selection on its row even where the rows have no ids of their own', () => {
      render(<DataGrid data={people} columns={columns} reorderableRows selectable />);
      fireEvent.click(rowCheckboxes()[1]);
      fireEvent.keyDown(rowGrips()[1], { key: 'End' });

      // Without `getRowId` a row is its position in `data` — which a move would otherwise rename.
      expect(namesInOrder()).toEqual(['Alice', 'Carol', 'Dan', 'Bob']);
      expect(checkedNamesInOrder()).toEqual(['Bob']);
    });

    it('stands the grips down while a sort decides the order, and hands them back after', () => {
      render(<DataGrid data={people} columns={columns} reorderableRows sortable getRowId={byId} />);
      fireEvent.click(screen.getByRole('button', { name: /Age/ }));
      expect(namesInOrder()).toEqual(['Bob', 'Alice', 'Dan', 'Carol']);

      const grip = rowGrips()[0];
      expect(grip).toHaveAttribute('aria-disabled', 'true');
      expect(grip).toHaveAttribute('title', 'Clear the sort to move rows');
      expect(grip).not.toHaveAttribute('draggable');

      // A third click on a header clears the sort, and the rows are the reader's again.
      fireEvent.click(screen.getByRole('button', { name: /Age/ }));
      fireEvent.click(screen.getByRole('button', { name: /Age/ }));
      expect(rowGrips()[0]).not.toHaveAttribute('aria-disabled');
      expect(rowGrips()[0]).toHaveAttribute('draggable', 'true');
    });

    it('will not move a row by keyboard while a sort is on', () => {
      const onRowOrderChange = vi.fn();
      render(
        <DataGrid
          data={people}
          columns={columns}
          reorderableRows
          sortable
          getRowId={byId}
          onRowOrderChange={onRowOrderChange}
          defaultSorting={[{ id: 'age', desc: false }]}
        />,
      );
      const before = namesInOrder();
      fireEvent.keyDown(rowGrips()[0], { key: 'ArrowDown' });
      expect(namesInOrder()).toEqual(before);
      expect(onRowOrderChange).not.toHaveBeenCalled();
    });

    it('gives the gutter a width of its own when the columns are resizable', () => {
      render(
        <DataGrid
          data={people}
          columns={columns}
          reorderableRows
          resizable
          selectable
          getRowId={byId}
        />,
      );
      // The gutter and the checkbox column are laid out beside the resizable columns, not among
      // them: a drag on a header must not come out of the space the grips live in.
      expect(columnWidths()).toEqual(['24px', '44px', '150px', '150px']);
    });

    it('does not open a row when the grip on it is used', () => {
      const onRowClick = vi.fn();
      render(
        <DataGrid
          data={people}
          columns={columns}
          reorderableRows
          getRowId={byId}
          onRowClick={onRowClick}
        />,
      );
      fireEvent.click(rowGrips()[0]);
      expect(onRowClick).not.toHaveBeenCalled();
    });
  });

  describe('expandable rows', () => {
    it('leaves the gutter out until there is something to open a row onto', () => {
      render(<DataGrid data={data} columns={columns} />);
      expect(screen.getAllByRole('cell')).toHaveLength(4);
      expect(screen.queryByRole('button', { name: /^Expand/ })).toBeNull();
    });

    it('puts a chevron on every row, shut, with nothing open under them', () => {
      render(<DataGrid data={people} columns={columns} renderExpanded={renderPerson} />);
      expect(expandToggles()).toHaveLength(4);
      expandToggles().forEach((toggle) => expect(toggle).toHaveAttribute('aria-expanded', 'false'));
      expect(openPanels()).toHaveLength(0);
    });

    it('opens a row onto its own content and shuts it again', async () => {
      const user = userEvent.setup();
      render(<DataGrid data={people} columns={columns} renderExpanded={renderPerson} />);

      await user.click(expandToggles()[1]);
      expect(openPanelNames()).toEqual(['Bob']);
      expect(expandToggles()[1]).toHaveAttribute('aria-expanded', 'true');

      await user.click(expandToggles()[1]);
      expect(openPanels()).toHaveLength(0);
      expect(expandToggles()[1]).toHaveAttribute('aria-expanded', 'false');
    });

    it('keeps more than one row open at a time, each panel under its own row', async () => {
      const user = userEvent.setup();
      render(<DataGrid data={people} columns={columns} renderExpanded={renderPerson} />);

      await user.click(expandToggles()[0]);
      await user.click(expandToggles()[2]);

      expect(openPanelNames()).toEqual(['Alice', 'Carol']);
      // A panel is its row's next neighbour, not something collected at the foot of the grid.
      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Alice');
      expect(rows[2]).toHaveTextContent('Detail for Alice');
    });

    it('spans the panel across every column, gutters included', async () => {
      const user = userEvent.setup();
      render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          selectable
          reorderableRows
          renderExpanded={renderPerson}
        />,
      );
      await user.click(expandToggles()[0]);
      // Two data columns, the grip gutter, the checkbox column and the chevron gutter.
      expect(openPanels()[0]).toHaveAttribute('colspan', '5');
    });

    it('names the panel from the chevron that opened it', async () => {
      const user = userEvent.setup();
      render(<DataGrid data={people} columns={columns} renderExpanded={renderPerson} />);

      // Nothing to point at while the row is shut.
      expect(expandToggles()[0]).not.toHaveAttribute('aria-controls');

      await user.click(expandToggles()[0]);
      expect(expandToggles()[0].getAttribute('aria-controls')).toBe(
        openPanels()[0].parentElement?.id,
      );
    });

    it('leaves the chevron off the rows that have nothing behind them', () => {
      render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          renderExpanded={renderPerson}
          getRowCanExpand={(row) => row.original.age > 30}
        />,
      );
      // Carol and Dan only — but the gutter is still there on every row, so the columns line up.
      expect(expandToggles()).toHaveLength(2);
      expect(screen.getAllByRole('cell')).toHaveLength(12);
    });

    it('starts with the rows named by defaultExpanded open', () => {
      render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          renderExpanded={renderPerson}
          defaultExpanded={['1', '3']}
        />,
      );
      expect(openPanelNames()).toEqual(['Alice', 'Carol']);
    });

    it('reports the open rows by id and by row', async () => {
      const user = userEvent.setup();
      const onExpandedChange = vi.fn();
      render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          renderExpanded={renderPerson}
          onExpandedChange={onExpandedChange}
        />,
      );
      await user.click(expandToggles()[2]);
      expect(onExpandedChange).toHaveBeenCalledWith(['3'], [people[2]]);
    });

    it('leaves a controlled grid shut until the caller opens it', async () => {
      const user = userEvent.setup();
      const onExpandedChange = vi.fn();
      const { rerender } = render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          renderExpanded={renderPerson}
          expanded={[]}
          onExpandedChange={onExpandedChange}
        />,
      );

      await user.click(expandToggles()[0]);
      expect(onExpandedChange).toHaveBeenCalledWith(['1'], [people[0]]);
      expect(openPanels()).toHaveLength(0);

      rerender(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          renderExpanded={renderPerson}
          expanded={['1']}
          onExpandedChange={onExpandedChange}
        />,
      );
      expect(openPanelNames()).toEqual(['Alice']);
    });

    it('names each chevron for its own row', () => {
      render(
        <DataGrid
          data={data}
          columns={columns}
          renderExpanded={renderPerson}
          expandRowLabel={(row) => `Expand ${row.original.name}`}
        />,
      );
      expect(screen.getByRole('button', { name: 'Expand Alice' })).toBeInTheDocument();
    });

    it('keeps a row open through a sort, with the panel still under it', async () => {
      const user = userEvent.setup();
      render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          sortable
          renderExpanded={renderPerson}
          defaultExpanded={['1']}
        />,
      );
      await user.click(screen.getByRole('button', { name: /Age/ }));

      // Ascending by age: Bob 25, Alice 30, Dan 36, Carol 41.
      expect(openPanelNames()).toEqual(['Alice']);
      const rows = screen.getAllByRole('row');
      expect(rows[2]).toHaveTextContent('Alice');
      expect(rows[3]).toHaveTextContent('Detail for Alice');
    });

    it('keeps a row open through a move, with the panel still under it', () => {
      render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          reorderableRows
          renderExpanded={renderPerson}
          defaultExpanded={['1']}
        />,
      );
      fireEvent.keyDown(rowGrips()[0], { key: 'ArrowDown' });

      expect(namesInOrder().slice(0, 3)).toEqual(['Bob', 'Alice', 'Detail for Alice']);
      expect(openPanelNames()).toEqual(['Alice']);
    });

    it('lays the gutter out beside the resizable columns rather than among them', () => {
      render(<DataGrid data={people} columns={columns} resizable renderExpanded={renderPerson} />);
      expect(columnWidths()).toEqual(['36px', '150px', '150px']);
    });

    it('does not open a row when the chevron on it is clicked', async () => {
      const user = userEvent.setup();
      const onRowClick = vi.fn();
      render(
        <DataGrid
          data={people}
          columns={columns}
          renderExpanded={renderPerson}
          onRowClick={onRowClick}
        />,
      );
      await user.click(expandToggles()[0]);
      expect(openPanelNames()).toEqual(['Alice']);
      expect(onRowClick).not.toHaveBeenCalled();
    });

    it('does not open a row when the chevron on it is reached by keyboard', async () => {
      const user = userEvent.setup();
      const onRowClick = vi.fn();
      render(
        <DataGrid
          data={people}
          columns={columns}
          renderExpanded={renderPerson}
          onRowClick={onRowClick}
        />,
      );
      expandToggles()[0].focus();
      // The key press reaches the row before the click it fires does, so stopping the click alone
      // would leave the space bar opening the row as well as the panel.
      await user.keyboard(' ');
      expect(openPanelNames()).toEqual(['Alice']);
      expect(onRowClick).not.toHaveBeenCalled();
    });

    it('fades the panel along with the row it belongs to', () => {
      render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          reorderableRows
          renderExpanded={renderPerson}
          defaultExpanded={['1']}
        />,
      );
      fireEvent.dragStart(rowGrips()[0], { dataTransfer: dragData() });

      const rows = screen.getAllByRole('row');
      expect(rows[1]).toHaveAttribute('data-dragging');
      expect(rows[2]).toHaveAttribute('data-dragging');
    });

    it('drops a carried row under the one whose panel it was let go over', () => {
      render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          reorderableRows
          renderExpanded={renderPerson}
          defaultExpanded={['2']}
        />,
      );
      // Rows: Alice, Bob, Bob's panel, Carol, Dan. Dan is let go over the panel, which stands for
      // the edge under Bob rather than for a row of its own.
      const panel = screen.getAllByRole('row')[3];
      const dataTransfer = dragData();
      giveRowBox(panel);
      fireEvent.dragStart(rowGrips()[3], { dataTransfer });
      fireRowDrag('dragOver', panel, dataTransfer, 105);
      fireRowDrag('drop', panel, dataTransfer, 105);
      fireEvent.dragEnd(rowGrips()[3]);

      expect(namesInOrder()).toEqual(['Alice', 'Bob', 'Detail for Bob', 'Dan', 'Carol']);
    });

    it('shuts the row that was open when expandMultiple is off', async () => {
      const user = userEvent.setup();
      render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          renderExpanded={renderPerson}
          expandMultiple={false}
        />,
      );

      await user.click(expandToggles()[0]);
      expect(openPanelNames()).toEqual(['Alice']);

      await user.click(expandToggles()[2]);
      expect(openPanelNames()).toEqual(['Carol']);
      expect(expandToggles()[0]).toHaveAttribute('aria-expanded', 'false');
      expect(expandToggles()[2]).toHaveAttribute('aria-expanded', 'true');
    });

    it('still shuts the open row on its own when expandMultiple is off', async () => {
      const user = userEvent.setup();
      render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          renderExpanded={renderPerson}
          expandMultiple={false}
        />,
      );
      // A chevron that shuts its own row opens nothing, so there is no newest row to keep and the
      // grid must not read the change as one.
      await user.click(expandToggles()[1]);
      await user.click(expandToggles()[1]);
      expect(openPanels()).toHaveLength(0);
    });

    it('reports only the row left open when expandMultiple is off', async () => {
      const user = userEvent.setup();
      const onExpandedChange = vi.fn();
      render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          renderExpanded={renderPerson}
          expandMultiple={false}
          defaultExpanded={['1']}
          onExpandedChange={onExpandedChange}
        />,
      );
      await user.click(expandToggles()[3]);
      expect(onExpandedChange).toHaveBeenCalledWith(['4'], [people[3]]);
    });

    it('leaves rows the caller opened alone until the next one is opened', async () => {
      const user = userEvent.setup();
      render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          renderExpanded={renderPerson}
          expandMultiple={false}
          defaultExpanded={['1', '3']}
        />,
      );
      // The option says what opening a row does, rather than overruling a caller holding the
      // state itself — so both stay open until a chevron is used.
      expect(openPanelNames()).toEqual(['Alice', 'Carol']);

      await user.click(expandToggles()[1]);
      expect(openPanelNames()).toEqual(['Bob']);
    });

    it('keeps every row open when expandMultiple is left alone', async () => {
      const user = userEvent.setup();
      render(
        <DataGrid data={people} columns={columns} getRowId={byId} renderExpanded={renderPerson} />,
      );
      await user.click(expandToggles()[0]);
      await user.click(expandToggles()[1]);
      expect(openPanelNames()).toEqual(['Alice', 'Bob']);
    });

    it('marks the panel rather than the row when a drop would land under an open row', () => {
      render(
        <DataGrid
          data={people}
          columns={columns}
          getRowId={byId}
          reorderableRows
          renderExpanded={renderPerson}
          defaultExpanded={['1']}
        />,
      );
      const alice = screen.getAllByRole('row')[1];
      const dataTransfer = dragData();
      giveRowBox(alice);
      fireEvent.dragStart(rowGrips()[2], { dataTransfer });
      // Below Alice's midpoint, so the line belongs under her panel and not between her and it.
      fireRowDrag('dragOver', alice, dataTransfer, 135);

      expect(screen.getAllByRole('row')[1]).not.toHaveAttribute('data-drop');
      expect(screen.getAllByRole('row')[2]).toHaveAttribute('data-drop', 'after');
    });
  });
  describe('editing', () => {
    it('changes nothing about a grid no column of which can be edited', () => {
      render(<DataGrid data={staff} columns={columns} />);
      expect(editableCells()).toHaveLength(0);
      expect(screen.queryByText('Press Enter to edit')).toBeNull();
    });

    it('makes every editable cell a tab stop, described by one hint for the grid', () => {
      render(<EditableGrid columns={nameOnlyColumns} />);

      const cells = editableCells();
      expect(cells).toHaveLength(2);
      cells.forEach((cell) => expect(cell).toHaveAttribute('tabindex', '0'));
      // The age column is not editable, so it stays exactly as it was.
      expect(cellAt(0, 1)).not.toHaveAttribute('tabindex');

      expect(screen.getByRole('cell', { name: 'Alice', description: 'Press Enter to edit' })).toBe(
        cells[0],
      );
    });

    it('lets the hint be reworded', () => {
      render(<EditableGrid columns={nameOnlyColumns} editCellHint="Double-click to change" />);
      expect(
        screen.getByRole('cell', { name: 'Alice', description: 'Double-click to change' }),
      ).toBeInTheDocument();
    });

    it('turns down the cells getCellCanEdit says no to', () => {
      render(
        <EditableGrid
          columns={nameOnlyColumns}
          getCellCanEdit={(cell) => cell.row.original.age > 28}
        />,
      );
      // Alice only; Bob's name is as unopenable as the age column beside it.
      expect(editableCells()).toHaveLength(1);
      expect(editableCells()[0]).toHaveTextContent('Alice');
    });

    it('opens on Enter with the editor named after its column, holding the cell value', async () => {
      const user = userEvent.setup();
      render(<EditableGrid columns={nameOnlyColumns} />);

      editableCells()[0].focus();
      await user.keyboard('{Enter}');

      const input = screen.getByRole('textbox', { name: 'Name' });
      expect(input).toHaveValue('Alice');
      expect(input).toHaveFocus();
      expect(editableCells()[0]).toHaveAttribute('data-editing');
    });

    it('picks a cell out on one click, without opening it', async () => {
      const user = userEvent.setup();
      render(<EditableGrid columns={nameOnlyColumns} />);

      await user.click(editableCells()[0]);

      expect(editableCells()[0]).toHaveFocus();
      expect(screen.queryByRole('textbox')).toBeNull();

      // And the highlight moves along with the clicks rather than piling up.
      await user.click(editableCells()[1]);
      expect(editableCells()[1]).toHaveFocus();
      expect(editableCells()[0]).not.toHaveFocus();
    });

    it('leaves a click on something inside the cell to whatever it landed on', async () => {
      const user = userEvent.setup();
      const linked: ColumnDef<Staff, unknown>[] = [
        {
          accessorKey: 'name',
          header: 'Name',
          meta: { editable: true },
          cell: (info) => <button type="button">{String(info.getValue())}</button>,
        },
      ];
      render(<EditableGrid columns={linked} />);

      await user.click(screen.getByRole('button', { name: 'Alice' }));

      expect(screen.getByRole('button', { name: 'Alice' })).toHaveFocus();
      expect(editableCells()[0]).not.toHaveFocus();
    });

    it('opens on F2 and on a double-click', async () => {
      const user = userEvent.setup();
      render(<EditableGrid columns={nameOnlyColumns} />);

      editableCells()[1].focus();
      await user.keyboard('{F2}');
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Bob');

      await user.keyboard('{Escape}');
      await user.dblClick(editableCells()[0]);
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Alice');
    });

    it('keeps the cell content in place, out of sight, so the column stays its width', async () => {
      const user = userEvent.setup();
      render(<EditableGrid columns={nameOnlyColumns} />);

      await user.dblClick(editableCells()[0]);

      // The editor is laid over the cell rather than put inside it, so what decides how wide the
      // column is stays what it always was: the cell's own content, hidden but still measured. A
      // text input left to speak for itself would ask for twenty characters.
      const ghost = cellGhost();
      expect(ghost).toHaveTextContent('Alice');
      // Hidden means hidden: not a second copy of the name for a screen reader to read out.
      expect(ghost).toHaveAttribute('aria-hidden', 'true');
      expect(screen.getAllByRole('textbox')).toHaveLength(1);
    });

    it('opens on a printable key, with that key in place of the value', async () => {
      const user = userEvent.setup();
      render(<EditableGrid columns={nameOnlyColumns} />);

      editableCells()[0].focus();
      await user.keyboard('Z');

      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Z');
    });

    it('leaves the cell alone for a space or a shortcut', async () => {
      const user = userEvent.setup();
      render(<EditableGrid columns={nameOnlyColumns} />);

      editableCells()[0].focus();
      await user.keyboard(' ');
      expect(screen.queryByRole('textbox')).toBeNull();

      await user.keyboard('{Control>}a{/Control}');
      expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('commits on Enter, reports the change and hands focus back to the cell', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<EditableGrid columns={nameOnlyColumns} onChange={onChange} />);

      editableCells()[0].focus();
      await user.keyboard('{Enter}');
      await user.clear(screen.getByRole('textbox', { name: 'Name' }));
      await user.keyboard('Alicia{Enter}');

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange.mock.calls[0][0]).toMatchObject({
        rowId: '1',
        columnId: 'name',
        value: 'Alicia',
        previousValue: 'Alice',
      });
      expect(onChange.mock.calls[0][0].row).toMatchObject({ id: 1, name: 'Alice' });

      expect(screen.queryByRole('textbox')).toBeNull();
      expect(editableCells()[0]).toHaveTextContent('Alicia');
      expect(editableCells()[0]).toHaveFocus();
    });

    it('says nothing when the value comes back unchanged', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<EditableGrid columns={nameOnlyColumns} onChange={onChange} />);

      editableCells()[0].focus();
      await user.keyboard('{Enter}{Enter}');

      expect(onChange).not.toHaveBeenCalled();
    });

    it('drops the draft on Escape and hands focus back', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<EditableGrid columns={nameOnlyColumns} onChange={onChange} />);

      editableCells()[0].focus();
      await user.keyboard('{Enter}');
      await user.keyboard('xyz{Escape}');

      expect(onChange).not.toHaveBeenCalled();
      expect(editableCells()[0]).toHaveTextContent('Alice');
      expect(editableCells()[0]).toHaveFocus();
    });

    it('commits on Tab and moves to the next editable cell without opening it', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<EditableGrid columns={nameOnlyColumns} onChange={onChange} />);

      editableCells()[0].focus();
      await user.keyboard('{Enter}Z{Tab}');

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('textbox')).toBeNull();
      expect(editableCells()[1]).toHaveFocus();
    });

    it('goes back a cell on Shift+Tab and stays put at either end', async () => {
      const user = userEvent.setup();
      render(<EditableGrid columns={nameOnlyColumns} />);

      editableCells()[1].focus();
      await user.keyboard('{Enter}{Shift>}{Tab}{/Shift}');
      expect(editableCells()[0]).toHaveFocus();

      // Already at the first editable cell, so there is nowhere further back to go.
      await user.keyboard('{Enter}{Shift>}{Tab}{/Shift}');
      expect(editableCells()[0]).toHaveFocus();
    });

    it('commits when focus leaves the cell for somewhere else entirely', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <>
          <EditableGrid columns={nameOnlyColumns} onChange={onChange} />
          <button type="button">Elsewhere</button>
        </>,
      );

      editableCells()[0].focus();
      await user.keyboard('{Enter}');
      await user.clear(screen.getByRole('textbox', { name: 'Name' }));
      await user.keyboard('Ada');
      await user.click(screen.getByRole('button', { name: 'Elsewhere' }));

      await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
      expect(onChange.mock.calls[0][0]).toMatchObject({ value: 'Ada' });
      // Focus is left where the user put it rather than being pulled back to the grid.
      expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
    });

    it('holds the editor open while the draft is turned down, and reverts it on blur', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const validated: ColumnDef<Staff, unknown>[] = [
        {
          accessorKey: 'name',
          header: 'Name',
          meta: {
            editable: true,
            validate: (value) =>
              typeof value === 'string' && value.trim() === '' ? 'Name is required' : undefined,
          },
        },
      ];
      render(
        <>
          <EditableGrid columns={validated} onChange={onChange} />
          <button type="button">Elsewhere</button>
        </>,
      );

      editableCells()[0].focus();
      await user.keyboard('{Enter}');
      await user.clear(screen.getByRole('textbox', { name: 'Name' }));
      await user.keyboard('{Enter}');

      const input = screen.getByRole('textbox', { name: 'Name' });
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAccessibleDescription('Name is required');
      expect(editableCells()[0]).toHaveAttribute('data-invalid');
      expect(screen.getByRole('status')).toHaveTextContent('Name is required');
      expect(onChange).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
      await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
      expect(onChange).not.toHaveBeenCalled();
      expect(editableCells()[0]).toHaveTextContent('Alice');
    });

    it('opens the cell defaultEditing names, on mount', () => {
      render(
        <EditableGrid
          columns={nameOnlyColumns}
          defaultEditing={{ rowId: '2', columnId: 'name' }}
        />,
      );
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Bob');
    });

    it('shows nothing for a position that names no editable cell', () => {
      render(<EditableGrid columns={nameOnlyColumns} editing={{ rowId: '2', columnId: 'age' }} />);
      expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('follows a controlled editing prop and reports where an editor would open', async () => {
      const user = userEvent.setup();
      const onEditingChange = vi.fn();
      const { rerender } = render(
        <EditableGrid columns={nameOnlyColumns} editing={null} onEditingChange={onEditingChange} />,
      );

      editableCells()[0].focus();
      await user.keyboard('{Enter}');
      // The caller holds the state, so nothing opens until it says so.
      expect(screen.queryByRole('textbox')).toBeNull();
      expect(onEditingChange).toHaveBeenCalledWith({ rowId: '1', columnId: 'name' });

      rerender(
        <EditableGrid
          columns={nameOnlyColumns}
          editing={{ rowId: '1', columnId: 'name' }}
          onEditingChange={onEditingChange}
        />,
      );
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Alice');
    });

    it('drops the draft when the editing prop is taken away from outside', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const { rerender } = render(
        <EditableGrid
          columns={nameOnlyColumns}
          editing={{ rowId: '1', columnId: 'name' }}
          onChange={onChange}
        />,
      );

      await user.clear(screen.getByRole('textbox', { name: 'Name' }));
      await user.keyboard('Ada');
      rerender(<EditableGrid columns={nameOnlyColumns} editing={null} onChange={onChange} />);

      expect(screen.queryByRole('textbox')).toBeNull();
      expect(onChange).not.toHaveBeenCalled();
      expect(editableCells()[0]).toHaveTextContent('Alice');
    });

    it('ends the session when the row being edited is gone', () => {
      const { rerender } = render(
        <DataGrid
          data={staff}
          columns={nameOnlyColumns}
          getRowId={staffId}
          defaultEditing={{ rowId: '2', columnId: 'name' }}
        />,
      );
      expect(screen.getByRole('textbox', { name: 'Name' })).toBeInTheDocument();

      rerender(
        <DataGrid
          data={[staff[0]]}
          columns={nameOnlyColumns}
          getRowId={staffId}
          defaultEditing={{ rowId: '2', columnId: 'name' }}
        />,
      );
      expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('keeps the editor with its row through a sort', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<EditableGrid columns={nameOnlyColumns} sortable sorting={[]} />);

      editableCells()[1].focus();
      await user.keyboard('{Enter}');
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Bob');

      // Descending by name puts Bob first; the editor goes with him rather than staying in row
      // two. The sort is turned from outside, since clicking a header would take focus out of
      // the editor and commit it on the way.
      rerender(
        <EditableGrid columns={nameOnlyColumns} sortable sorting={[{ id: 'name', desc: true }]} />,
      );

      expect(editableCells()[0]).toHaveAttribute('data-editing');
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Bob');
    });

    it('hands back a number from the number editor, and null once it is cleared', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<EditableGrid onChange={onChange} />);

      cellAt(0, 1).focus();
      await user.keyboard('{Enter}');
      const input = screen.getByRole('textbox', { name: 'Age' });
      await user.clear(input);
      await user.keyboard('31{Enter}');

      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ columnId: 'age', value: 31, previousValue: 30 }),
      );

      cellAt(0, 1).focus();
      await user.keyboard('{Enter}');
      await user.clear(screen.getByRole('textbox', { name: 'Age' }));
      await user.keyboard('{Enter}');
      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ columnId: 'age', value: null }),
      );
    });

    it('commits the option picked in the select editor', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<EditableGrid onChange={onChange} />);

      await user.dblClick(cellAt(0, 2));
      await user.click(await screen.findByRole('option', { name: 'Viewer' }));

      await waitFor(() =>
        expect(onChange).toHaveBeenCalledWith(
          expect.objectContaining({ columnId: 'role', value: 'viewer', previousValue: 'admin' }),
        ),
      );
      expect(cellAt(0, 2)).toHaveTextContent('viewer');
    });

    it('lets the first Escape shut the popup and the second end the edit', async () => {
      const user = userEvent.setup();
      render(<EditableGrid />);

      await user.dblClick(cellAt(0, 2));
      expect(await screen.findByRole('listbox')).toBeInTheDocument();

      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
      expect(cellAt(0, 2)).toHaveAttribute('data-editing');

      await user.keyboard('{Escape}');
      await waitFor(() => expect(cellAt(0, 2)).not.toHaveAttribute('data-editing'));
    });

    it("shows the option's label, not its value, in the select editor's trigger", async () => {
      const user = userEvent.setup();
      render(<EditableGrid />);

      await user.dblClick(cellAt(0, 2));
      expect(await screen.findByRole('listbox')).toBeInTheDocument();
      // Shut the popup, so the only place the label could come from is the trigger itself.
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());

      expect(screen.getByRole('combobox', { name: 'Role' })).toHaveTextContent('Admin');
    });

    it('hands a custom editor the draft and takes the value it commits', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();

      function Upper({ value, onChange: setValue, commit }: DataGridEditorProps<Staff, unknown>) {
        return (
          <input
            aria-label="Shout"
            value={String(value ?? '')}
            onChange={(event) => setValue(event.target.value)}
            onBlur={() => commit(String(value ?? '').toUpperCase())}
          />
        );
      }

      const custom: ColumnDef<Staff, unknown>[] = [
        { accessorKey: 'name', header: 'Name', meta: { editable: true, editor: Upper } },
      ];
      render(
        <>
          <EditableGrid columns={custom} onChange={onChange} />
          <button type="button">Elsewhere</button>
        </>,
      );

      await user.dblClick(editableCells()[0]);
      expect(screen.getByLabelText('Shout')).toHaveValue('Alice');

      await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
      await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
      expect(onChange.mock.calls[0][0]).toMatchObject({ value: 'ALICE' });
    });

    it('keeps the row click handler out of Enter on a cell and clicks inside the editor', async () => {
      const user = userEvent.setup();
      const onRowClick = vi.fn();
      render(<EditableGrid columns={nameOnlyColumns} onRowClick={onRowClick} />);

      editableCells()[0].focus();
      await user.keyboard('{Enter}');
      expect(onRowClick).not.toHaveBeenCalled();

      await user.click(screen.getByRole('textbox', { name: 'Name' }));
      expect(onRowClick).not.toHaveBeenCalled();
    });
  });
});
