import type { FC } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataGrid } from '@ontoui/react';
import { Demo } from './Demo';

interface Person {
  id: number;
  name: string;
  role: string;
  status: string;
}

const demoData: Person[] = [
  { id: 1, name: 'Alice Martin', role: 'Engineer', status: 'Active' },
  { id: 2, name: 'Bob Chen', role: 'Designer', status: 'Active' },
  { id: 3, name: 'Carol Kim', role: 'Manager', status: 'Inactive' },
];

const demoColumns: ColumnDef<Person, unknown>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'role', header: 'Role' },
  { accessorKey: 'status', header: 'Status' },
];

export const GeneralDemo: FC = () => (
  <Demo stretch>
    <DataGrid data={demoData} columns={demoColumns} style={{ width: '100%' }} />
  </Demo>
);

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
