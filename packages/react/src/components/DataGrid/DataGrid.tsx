import { useReactTable, getCoreRowModel, flexRender } from '@tanstack/react-table';
import type { ColumnDef, Row } from '@tanstack/react-table';
import styles from './DataGrid.module.css';

export interface DataGridProps<TData> {
  className?: string;
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  loading?: boolean;
  emptyText?: string;
  striped?: boolean;
  bordered?: boolean;
  stickyHeader?: boolean;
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
  onRowClick,
  ...rest
}: DataGridProps<TData>) {
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const cls = [
    styles.DataGrid,
    striped && styles.DataGrid_striped,
    bordered && styles.DataGrid_bordered,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const theadCls = [styles['DataGrid-Head'], stickyHeader && styles['DataGrid-Head_sticky']]
    .filter(Boolean)
    .join(' ');

  const rows = table.getRowModel().rows;
  const isEmpty = !loading && rows.length === 0;

  return (
    <div className={cls} {...rest}>
      <table className={styles['DataGrid-Table']}>
        <thead className={theadCls}>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id} className={styles['DataGrid-HeaderRow']}>
              {headerGroup.headers.map((header) => (
                <th key={header.id} className={styles['DataGrid-HeaderCell']}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className={styles['DataGrid-Body']}>
          {loading ? (
            <tr className={styles['DataGrid-Row']}>
              <td className={styles['DataGrid-Cell']} colSpan={columns.length}>
                <span className={styles['DataGrid-StateText']}>Loading…</span>
              </td>
            </tr>
          ) : isEmpty ? (
            <tr className={styles['DataGrid-Row']}>
              <td className={styles['DataGrid-Cell']} colSpan={columns.length}>
                <span className={styles['DataGrid-StateText']}>{emptyText}</span>
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={row.id}
                className={[styles['DataGrid-Row'], onRowClick && styles['DataGrid-Row_clickable']]
                  .filter(Boolean)
                  .join(' ')}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className={styles['DataGrid-Cell']}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

DataGrid.displayName = 'DataGrid';
