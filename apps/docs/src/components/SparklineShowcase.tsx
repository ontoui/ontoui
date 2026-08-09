import type { CSSProperties, FC } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataGrid, Sparkline } from '@ontoui/react';

const column: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '20px',
  alignItems: 'flex-start',
  marginBlockStart: '16px',
};

const row: CSSProperties = {
  display: 'flex',
  gap: '24px',
  flexWrap: 'wrap',
  alignItems: 'center',
  marginBlockStart: '16px',
};

const sentence: CSSProperties = {
  fontSize: '15px',
  lineHeight: 1.7,
  color: '#374151',
  maxWidth: '46ch',
};

const hint: CSSProperties = {
  fontSize: '13px',
  color: '#6b7280',
};

const card: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
  padding: '16px 18px',
  border: '1px solid #e5e7eb',
  borderRadius: '10px',
  minWidth: '180px',
};

const cardLabel: CSSProperties = {
  fontSize: '13px',
  color: '#6b7280',
};

const cardValue: CSSProperties = {
  fontSize: '24px',
  fontWeight: 600,
  color: '#111827',
  fontVariantNumeric: 'tabular-nums',
};

const requests = [12, 18, 15, 26, 24, 33, 30, 41, 38, 47, 44, 52];
const latency = [180, 172, 190, 165, 158, 149, 160, 141, 138, 130, 126, 118];
const deploys = [3, 5, 2, 6, 4, 8, 5, 9, 7, 6, 10, 8];
const flow = [-4, -2, 1, 3, -1, 5, 6, 2, -3, 4, 7, 9];

export const GeneralDemo: FC = () => (
  <div className="not-content" style={column}>
    <p style={sentence}>
      Requests are up over the last twelve weeks{' '}
      <Sparkline.Root data={requests}>
        <Sparkline.Line />
        <Sparkline.Spot />
      </Sparkline.Root>{' '}
      while latency has come down{' '}
      <Sparkline.Root data={latency} color="success">
        <Sparkline.Line />
        <Sparkline.Spot />
      </Sparkline.Root>
      .
    </p>
  </div>
);

export const MarksDemo: FC = () => (
  <div className="not-content" style={row}>
    <Sparkline.Root data={requests} width={120} height={32} aria-label="Line">
      <Sparkline.Line />
    </Sparkline.Root>
    <Sparkline.Root data={requests} width={120} height={32} aria-label="Area and line">
      <Sparkline.Area />
      <Sparkline.Line />
      <Sparkline.Spot />
    </Sparkline.Root>
    <Sparkline.Root data={deploys} width={120} height={32} aria-label="Bars">
      <Sparkline.Bars />
    </Sparkline.Root>
  </div>
);

export const BaselineDemo: FC = () => (
  <div className="not-content" style={column}>
    <Sparkline.Root data={flow} width={160} height={40}>
      <Sparkline.Bars />
      <Sparkline.Baseline />
    </Sparkline.Root>
    <span style={hint}>
      Zero falls inside the range, so the bars stand on it — the negative weeks hang below.
    </span>
  </div>
);

export const CardDemo: FC = () => (
  <div className="not-content" style={row}>
    <div style={card}>
      <span style={cardLabel}>Requests / week</span>
      <span style={cardValue}>52k</span>
      <Sparkline.Root data={requests} width={148} height={36} aria-hidden>
        <Sparkline.Area />
        <Sparkline.Line />
        <Sparkline.Spot />
      </Sparkline.Root>
    </div>
    <div style={card}>
      <span style={cardLabel}>p95 latency</span>
      <span style={cardValue}>118 ms</span>
      <Sparkline.Root data={latency} width={148} height={36} color="success" aria-hidden>
        <Sparkline.Area />
        <Sparkline.Line />
        <Sparkline.Spot />
      </Sparkline.Root>
    </div>
  </div>
);

interface Service {
  name: string;
  errors: string;
  trend: number[];
}

const services: Service[] = [
  { name: 'checkout', errors: '0.4%', trend: [2, 3, 2, 5, 4, 7, 6, 9] },
  { name: 'search', errors: '0.1%', trend: [8, 7, 7, 5, 6, 4, 3, 2] },
  { name: 'billing', errors: '1.2%', trend: [4, 4, 5, 4, 6, 5, 6, 5] },
];

const serviceColumns: ColumnDef<Service, unknown>[] = [
  { accessorKey: 'name', header: 'Service' },
  { accessorKey: 'errors', header: 'Errors' },
  {
    accessorKey: 'trend',
    header: 'Last 8h',
    cell: ({ row }) => (
      <Sparkline.Root
        data={row.original.trend}
        width={72}
        height={18}
        color={row.original.name === 'checkout' ? 'danger' : 'default'}
      >
        <Sparkline.Line />
        <Sparkline.Spot />
      </Sparkline.Root>
    ),
  },
];

export const GridDemo: FC = () => (
  <div className="not-content" style={{ ...column, alignItems: 'stretch' }}>
    <DataGrid data={services} columns={serviceColumns} style={{ width: '100%' }} />
  </div>
);

export const ColorDemo: FC = () => (
  <div className="not-content" style={row}>
    {(['default', 'success', 'warning', 'danger'] as const).map((color) => (
      <Sparkline.Root key={color} data={requests} width={100} height={24} color={color}>
        <Sparkline.Area />
        <Sparkline.Line />
        <Sparkline.Spot />
      </Sparkline.Root>
    ))}
  </div>
);

export const GapsDemo: FC = () => (
  <div className="not-content" style={column}>
    <Sparkline.Root data={[12, 18, null, null, 24, 33, 30, null, 38, 47]} width={160} height={40}>
      <Sparkline.Line />
      <Sparkline.Spot />
    </Sparkline.Root>
    <span style={hint}>
      The weeks with no reading keep their place on the axis, and the line breaks rather than
      drawing across them.
    </span>
  </div>
);
