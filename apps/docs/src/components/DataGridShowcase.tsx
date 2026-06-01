import type { FC } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataGrid } from '@ontoui/react';

interface Demo {
  id: number;
  name: string;
  role: string;
  status: string;
}

const demoData: Demo[] = [
  { id: 1, name: 'Alice Martin', role: 'Engineer', status: 'Active' },
  { id: 2, name: 'Bob Chen', role: 'Designer', status: 'Active' },
  { id: 3, name: 'Carol Kim', role: 'Manager', status: 'Inactive' },
];

const demoColumns: ColumnDef<Demo, unknown>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'role', header: 'Role' },
  { accessorKey: 'status', header: 'Status' },
];

const row: React.CSSProperties = {
  display: 'flex',
  gap: '12px',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  marginBlockStart: '16px',
};

export const GeneralDemo: FC = () => (
  <div className="not-content" style={row}>
    <DataGrid data={demoData} columns={demoColumns} style={{ width: '100%' }} />
  </div>
);

export const StripedDemo: FC = () => (
  <div className="not-content" style={row}>
    <DataGrid data={demoData} columns={demoColumns} striped style={{ width: '100%' }} />
  </div>
);

export const BorderedDemo: FC = () => (
  <div className="not-content" style={row}>
    <DataGrid data={demoData} columns={demoColumns} bordered style={{ width: '100%' }} />
  </div>
);

export const LoadingDemo: FC = () => (
  <div className="not-content" style={row}>
    <DataGrid data={[]} columns={demoColumns} loading style={{ width: '100%' }} />
  </div>
);

export const EmptyDemo: FC = () => (
  <div className="not-content" style={row}>
    <DataGrid
      data={[]}
      columns={demoColumns}
      emptyText="No results found"
      style={{ width: '100%' }}
    />
  </div>
);
