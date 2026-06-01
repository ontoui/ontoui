import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ColumnDef } from '@tanstack/react-table';
import { DataGrid } from './DataGrid';

interface Person {
  id: number;
  name: string;
  age: number;
}

const data: Person[] = [
  { id: 1, name: 'Alice', age: 30 },
  { id: 2, name: 'Bob', age: 25 },
];

const columns: ColumnDef<Person, unknown>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age' },
];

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
});
