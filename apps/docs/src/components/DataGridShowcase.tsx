import { useState, type FC } from 'react';
import type { ColumnDef, ColumnSizingState, SortingState } from '@tanstack/react-table';
import { Button, Chip, DataGrid, Sparkline } from '@ontoui/react';
import type { DataGridCellPosition, DataGridEditorProps } from '@ontoui/react';
import { Demo } from './Demo';

interface Person {
  id: number;
  name: string;
  role: string;
  tasks: number;
  status: string;
  /** Tasks closed each week, which only the expanded panel has room for. */
  trend: number[];
}

const demoData: Person[] = [
  {
    id: 1,
    name: 'Alice Martin',
    role: 'Engineer',
    tasks: 12,
    status: 'Active',
    trend: [3, 5, 4, 7, 6, 9, 8, 11],
  },
  {
    id: 2,
    name: 'Bob Chen',
    role: 'Designer',
    tasks: 4,
    status: 'Active',
    trend: [6, 4, 5, 3, 6, 5, 7, 6],
  },
  {
    id: 3,
    name: 'Carol Kim',
    role: 'Manager',
    tasks: 27,
    status: 'Inactive',
    trend: [14, 12, 15, 11, 9, 10, 7, 5],
  },
  {
    id: 4,
    name: 'Dan Okafor',
    role: 'Engineer',
    tasks: 8,
    status: 'Active',
    trend: [2, 3, 3, 5, 4, 6, 8, 9],
  },
  {
    id: 5,
    name: 'Erin Walsh',
    role: 'Designer',
    tasks: 19,
    status: 'Inactive',
    trend: [9, 11, 8, 10, 7, 6, 8, 4],
  },
];

const demoColumns: ColumnDef<Person, unknown>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'role', header: 'Role' },
  { accessorKey: 'tasks', header: 'Tasks' },
  { accessorKey: 'status', header: 'Status' },
];

/** Widths a resizable grid starts from, and the bounds a drag stays inside. */
const resizableColumns: ColumnDef<Person, unknown>[] = [
  { accessorKey: 'name', header: 'Name', size: 200, minSize: 120 },
  { accessorKey: 'role', header: 'Role', size: 170, minSize: 100 },
  { accessorKey: 'tasks', header: 'Tasks', size: 110, minSize: 80, maxSize: 200 },
  { accessorKey: 'status', header: 'Status', size: 160, minSize: 100 },
];

const resizeLabel = (header: { column: { columnDef: { header?: unknown } } }) =>
  `Resize ${String(header.column.columnDef.header)}`;

const reorderLabel = (header: { column: { columnDef: { header?: unknown } } }) =>
  `Reorder ${String(header.column.columnDef.header)}`;

const reorderRowLabel = (row: { original: Person }) => `Reorder ${row.original.name}`;

const byId = (person: Person) => String(person.id);

/** A resizable grid is as wide as its columns, so it hugs them rather than stretching past them. */
const resizableStyle = { width: 'fit-content', maxWidth: '100%' } as const;

export const GeneralDemo: FC = () => (
  <Demo stretch>
    <DataGrid data={demoData} columns={demoColumns} style={{ width: '100%' }} />
  </Demo>
);

export const SortableDemo: FC = () => (
  <Demo stretch>
    <DataGrid data={demoData} columns={demoColumns} sortable style={{ width: '100%' }} />
  </Demo>
);

export const DefaultSortingDemo: FC = () => (
  <Demo stretch>
    <DataGrid
      data={demoData}
      columns={demoColumns}
      sortable
      defaultSorting={[{ id: 'tasks', desc: true }]}
      style={{ width: '100%' }}
    />
  </Demo>
);

export const ControlledSortingDemo: FC = () => {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'name', desc: false }]);

  return (
    <Demo stretch column gap={8}>
      <DataGrid
        data={demoData}
        columns={demoColumns}
        sortable
        sorting={sorting}
        onSortingChange={setSorting}
        style={{ width: '100%' }}
      />
      <span style={{ fontSize: 13, color: '#6d7180' }}>
        {sorting.length === 0
          ? 'Unsorted'
          : `Sorted by ${sorting.map((s) => `${s.id} ${s.desc ? '↓' : '↑'}`).join(', ')}`}
      </span>
    </Demo>
  );
};

export const SelectableDemo: FC = () => (
  <Demo stretch>
    <DataGrid
      data={demoData}
      columns={demoColumns}
      selectable
      getRowId={(person) => String(person.id)}
      selectRowLabel={(row) => `Select ${row.original.name}`}
      style={{ width: '100%' }}
    />
  </Demo>
);

export const ControlledSelectionDemo: FC = () => {
  const [selection, setSelection] = useState<string[]>(['2']);

  return (
    <Demo stretch column gap={8}>
      <DataGrid
        data={demoData}
        columns={demoColumns}
        selectable
        sortable
        getRowId={(person) => String(person.id)}
        selectRowLabel={(row) => `Select ${row.original.name}`}
        selection={selection}
        onSelectionChange={setSelection}
        style={{ width: '100%' }}
      />
      <span style={{ fontSize: 13, color: '#6d7180' }}>
        {selection.length === 0
          ? 'No rows selected'
          : `${selection.length} of ${demoData.length} selected: ` +
            demoData
              .filter((person) => selection.includes(String(person.id)))
              .map((person) => person.name)
              .join(', ')}
      </span>
    </Demo>
  );
};

export const ResizableDemo: FC = () => (
  <Demo stretch>
    <DataGrid
      data={demoData}
      columns={resizableColumns}
      resizable
      sortable
      resizeColumnLabel={resizeLabel}
      style={resizableStyle}
    />
  </Demo>
);

export const ControlledColumnSizingDemo: FC = () => {
  const [columnSizing, setColumnSizing] = useState<ColumnSizingState>({});

  return (
    <Demo stretch column gap={8}>
      <DataGrid
        data={demoData}
        columns={resizableColumns}
        resizable
        columnResizeMode="onEnd"
        columnSizing={columnSizing}
        onColumnSizingChange={setColumnSizing}
        resizeColumnLabel={resizeLabel}
        style={resizableStyle}
      />
      <span style={{ fontSize: 13, color: '#6d7180' }}>
        {Object.keys(columnSizing).length === 0
          ? 'Default widths'
          : Object.entries(columnSizing)
              .map(([id, width]) => `${id} ${Math.round(width)}px`)
              .join(', ')}
      </span>
    </Demo>
  );
};

export const ReorderableDemo: FC = () => (
  <Demo stretch>
    <DataGrid
      data={demoData}
      columns={demoColumns}
      reorderableColumns
      sortable
      reorderColumnLabel={reorderLabel}
      style={{ width: '100%' }}
    />
  </Demo>
);

export const ControlledColumnOrderDemo: FC = () => {
  const [columnOrder, setColumnOrder] = useState<string[]>(['status', 'name', 'role', 'tasks']);

  return (
    <Demo stretch column gap={8}>
      <DataGrid
        data={demoData}
        columns={demoColumns}
        reorderableColumns
        columnOrder={columnOrder}
        onColumnOrderChange={setColumnOrder}
        reorderColumnLabel={reorderLabel}
        style={{ width: '100%' }}
      />
      <span style={{ fontSize: 13, color: '#6d7180' }}>{columnOrder.join(' → ')}</span>
    </Demo>
  );
};

export const ReorderableRowsDemo: FC = () => (
  <Demo stretch>
    <DataGrid
      data={demoData}
      columns={demoColumns}
      reorderableRows
      getRowId={byId}
      reorderRowLabel={reorderRowLabel}
      style={{ width: '100%' }}
    />
  </Demo>
);

export const RowOrderAndSortingDemo: FC = () => (
  <Demo stretch>
    <DataGrid
      data={demoData}
      columns={demoColumns}
      reorderableRows
      sortable
      getRowId={byId}
      reorderRowLabel={reorderRowLabel}
      style={{ width: '100%' }}
    />
  </Demo>
);

export const ControlledRowOrderDemo: FC = () => {
  const [rowOrder, setRowOrder] = useState<string[]>(['3', '1', '5', '2', '4']);

  return (
    <Demo stretch column gap={8}>
      <DataGrid
        data={demoData}
        columns={demoColumns}
        reorderableRows
        selectable
        getRowId={byId}
        rowOrder={rowOrder}
        onRowOrderChange={setRowOrder}
        reorderRowLabel={reorderRowLabel}
        selectRowLabel={(row) => `Select ${row.original.name}`}
        style={{ width: '100%' }}
      />
      <span style={{ fontSize: 13, color: '#6d7180' }}>
        {rowOrder
          .map((id) => demoData.find((person) => String(person.id) === id)?.name)
          .filter(Boolean)
          .join(' → ')}
      </span>
    </Demo>
  );
};

/**
 * What a row opens onto. Deliberately nothing like another row of cells: the point of a panel is
 * that it is free of the grid it hangs under, so this one is prose, a chart and a couple of chips.
 */
const PersonDetail: FC<{ person: Person }> = ({ person }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
    <div style={{ flex: '1 1 260px', display: 'grid', gap: 8 }}>
      <p style={{ margin: 0, lineHeight: 1.6 }}>
        {person.name} has been on the {person.role.toLowerCase()} rotation since March, and is
        carrying {person.tasks} open {person.tasks === 1 ? 'task' : 'tasks'} across two projects.
        {person.status === 'Active'
          ? ' Available for review this week.'
          : ' Away until the end of the month.'}
      </p>
      <div style={{ display: 'flex', gap: 6 }}>
        <Chip.Root color={person.status === 'Active' ? 'success' : undefined}>
          <Chip.Text>{person.status}</Chip.Text>
        </Chip.Root>
        <Chip.Root>
          <Chip.Text>{person.role}</Chip.Text>
        </Chip.Root>
      </div>
    </div>
    <div style={{ display: 'grid', gap: 6 }}>
      <span style={{ fontSize: 12, color: '#6d7180' }}>Tasks closed, last 8 weeks</span>
      <Sparkline.Root
        data={person.trend}
        width={160}
        height={36}
        color={person.status === 'Active' ? 'success' : 'default'}
      >
        <Sparkline.Area />
        <Sparkline.Line />
        <Sparkline.Spot />
      </Sparkline.Root>
    </div>
  </div>
);

const expandLabel = (row: { original: Person }) => `Expand ${row.original.name}`;

export const ExpandableRowsDemo: FC = () => (
  <Demo stretch>
    <DataGrid
      data={demoData}
      columns={demoColumns}
      getRowId={byId}
      renderExpanded={(row) => <PersonDetail person={row.original} />}
      expandRowLabel={expandLabel}
      style={{ width: '100%' }}
    />
  </Demo>
);

export const ExpandableSomeRowsDemo: FC = () => (
  <Demo stretch>
    <DataGrid
      data={demoData}
      columns={demoColumns}
      getRowId={byId}
      striped
      renderExpanded={(row) => <PersonDetail person={row.original} />}
      getRowCanExpand={(row) => row.original.status === 'Active'}
      expandRowLabel={expandLabel}
      style={{ width: '100%' }}
    />
  </Demo>
);

export const SingleExpandedDemo: FC = () => (
  <Demo stretch>
    <DataGrid
      data={demoData}
      columns={demoColumns}
      getRowId={byId}
      renderExpanded={(row) => <PersonDetail person={row.original} />}
      expandRowLabel={expandLabel}
      expandMultiple={false}
      style={{ width: '100%' }}
    />
  </Demo>
);

export const ControlledExpandedDemo: FC = () => {
  const [expanded, setExpanded] = useState<string[]>(['2']);

  return (
    <Demo stretch column gap={8}>
      <div style={{ display: 'flex', gap: 8 }}>
        <Button.Root variant="secondary" onClick={() => setExpanded(demoData.map(byId))}>
          Open all
        </Button.Root>
        <Button.Root variant="secondary" onClick={() => setExpanded([])}>
          Close all
        </Button.Root>
      </div>
      <DataGrid
        data={demoData}
        columns={demoColumns}
        getRowId={byId}
        expanded={expanded}
        onExpandedChange={setExpanded}
        renderExpanded={(row) => <PersonDetail person={row.original} />}
        expandRowLabel={expandLabel}
        style={{ width: '100%' }}
      />
    </Demo>
  );
};

export const StripedDemo: FC = () => (
  <Demo stretch>
    <DataGrid data={demoData} columns={demoColumns} striped style={{ width: '100%' }} />
  </Demo>
);

export const BorderedDemo: FC = () => (
  <Demo stretch>
    <DataGrid data={demoData} columns={demoColumns} bordered style={{ width: '100%' }} />
  </Demo>
);

export const StickyHeaderDemo: FC = () => (
  <Demo stretch>
    <DataGrid
      data={demoData}
      columns={demoColumns}
      stickyHeader
      sortable
      style={{ width: '100%', maxHeight: 180 }}
    />
  </Demo>
);

export const LoadingDemo: FC = () => (
  <Demo stretch>
    <DataGrid data={[]} columns={demoColumns} loading style={{ width: '100%' }} />
  </Demo>
);

export const EmptyDemo: FC = () => (
  <Demo stretch>
    <DataGrid
      data={[]}
      columns={demoColumns}
      emptyText="No results found"
      style={{ width: '100%' }}
    />
  </Demo>
);

/* Editing
   --------------------------------------------------------------------------------------------- */

const roleOptions = [
  { value: 'Engineer', label: 'Engineer' },
  { value: 'Designer', label: 'Designer' },
  { value: 'Manager', label: 'Manager' },
];

const statusOptions = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
];

/** A text column and a number column, the two editors that need no configuring. */
const editableColumns: ColumnDef<Person, unknown>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { accessorKey: 'role', header: 'Role' },
  { accessorKey: 'tasks', header: 'Tasks', meta: { editable: true } },
  { accessorKey: 'status', header: 'Status' },
];

/** One column per built-in editor, each configured the way its own kind of value wants. */
const editorColumns: ColumnDef<Person, unknown>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  {
    accessorKey: 'role',
    header: 'Role',
    meta: { editable: true, editor: { type: 'select', options: roleOptions } },
  },
  {
    accessorKey: 'tasks',
    header: 'Tasks',
    meta: { editable: true, editor: { type: 'number', min: 0, max: 99 } },
  },
  {
    accessorKey: 'status',
    header: 'Status',
    meta: { editable: true, editor: { type: 'select', options: statusOptions } },
  },
];

const validatedColumns: ColumnDef<Person, unknown>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
    meta: {
      editable: true,
      validate: (value) =>
        typeof value === 'string' && value.trim() === '' ? 'Name is required' : undefined,
    },
  },
  { accessorKey: 'role', header: 'Role' },
  {
    accessorKey: 'tasks',
    header: 'Tasks',
    meta: {
      editable: true,
      editor: { type: 'number' },
      validate: (value) => (typeof value === 'number' ? undefined : 'Tasks is required'),
    },
  },
  { accessorKey: 'status', header: 'Status' },
];

/**
 * Editing changes nothing by itself — the grid says what was edited and to what, and the rows
 * are the caller's to write. This hook is that write, shared by every demo below.
 */
function useEditableRows() {
  const [rows, setRows] = useState(demoData);

  return {
    rows,
    apply: (change: { rowId: string; columnId: string; value: unknown }) =>
      setRows((current) =>
        current.map((row) =>
          byId(row) === change.rowId ? { ...row, [change.columnId]: change.value } : row,
        ),
      ),
  };
}

export const EditableDemo: FC = () => {
  const { rows, apply } = useEditableRows();
  const [last, setLast] = useState('Nothing edited yet');

  return (
    <Demo stretch column gap={8}>
      <DataGrid
        data={rows}
        columns={editableColumns}
        getRowId={byId}
        onCellValueChange={(change) => {
          apply(change);
          setLast(`${change.columnId}: ${String(change.previousValue)} → ${String(change.value)}`);
        }}
        style={{ width: '100%' }}
      />
      <span style={{ fontSize: 13, color: '#6d7180' }}>{last}</span>
    </Demo>
  );
};

export const EditorsDemo: FC = () => {
  const { rows, apply } = useEditableRows();

  return (
    <Demo stretch>
      <DataGrid
        data={rows}
        columns={editorColumns}
        getRowId={byId}
        onCellValueChange={apply}
        style={{ width: '100%' }}
      />
    </Demo>
  );
};

export const ValidationDemo: FC = () => {
  const { rows, apply } = useEditableRows();

  return (
    <Demo stretch>
      <DataGrid
        data={rows}
        columns={validatedColumns}
        getRowId={byId}
        onCellValueChange={apply}
        style={{ width: '100%' }}
      />
    </Demo>
  );
};

/** A slider rather than a field, which is the sort of thing only a component can be. */
const TasksSlider: FC<DataGridEditorProps<Person, unknown>> = ({ value, onChange, commit }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0.5rem 1rem' }}>
    <input
      type="range"
      min={0}
      max={40}
      autoFocus
      value={typeof value === 'number' ? value : 0}
      onChange={(event) => onChange(Number(event.target.value))}
      style={{ flex: 1 }}
    />
    <span style={{ minWidth: 20, fontSize: 13 }}>{String(value)}</span>
    <Button.Root variant="secondary" onClick={() => commit()}>
      Set
    </Button.Root>
  </div>
);

const customEditorColumns: ColumnDef<Person, unknown>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'role', header: 'Role' },
  {
    accessorKey: 'tasks',
    header: 'Tasks',
    size: 260,
    meta: { editable: true, editor: TasksSlider },
  },
  { accessorKey: 'status', header: 'Status' },
];

export const CustomEditorDemo: FC = () => {
  const { rows, apply } = useEditableRows();

  return (
    <Demo stretch>
      <DataGrid
        data={rows}
        columns={customEditorColumns}
        getRowId={byId}
        onCellValueChange={apply}
        style={{ width: '100%' }}
      />
    </Demo>
  );
};

export const ControlledEditingDemo: FC = () => {
  const { rows, apply } = useEditableRows();
  const [editing, setEditing] = useState<DataGridCellPosition | null>(null);

  return (
    <Demo stretch column gap={8}>
      <div style={{ display: 'flex', gap: 8 }}>
        <Button.Root
          variant="secondary"
          onClick={() => setEditing({ rowId: '1', columnId: 'name' })}
        >
          Edit Alice&rsquo;s name
        </Button.Root>
        <Button.Root variant="secondary" onClick={() => setEditing(null)}>
          Close
        </Button.Root>
      </div>
      <DataGrid
        data={rows}
        columns={editableColumns}
        getRowId={byId}
        editing={editing}
        onEditingChange={setEditing}
        onCellValueChange={apply}
        style={{ width: '100%' }}
      />
    </Demo>
  );
};
