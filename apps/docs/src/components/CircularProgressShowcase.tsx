import { useEffect, useState, type CSSProperties, type FC } from 'react';
import { CircularProgress } from '@ontoui/react';

const row: CSSProperties = {
  display: 'flex',
  gap: '28px',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  marginBlockStart: '16px',
};

const column: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  alignItems: 'flex-start',
  marginBlockStart: '16px',
};

const hint: CSSProperties = {
  fontSize: '13px',
  color: '#6b7280',
};

/** A value that climbs to 100 and starts over, so the demos show a ring actually filling. */
function useRunningValue(step = 4, interval = 400): number {
  const [value, setValue] = useState(12);

  useEffect(() => {
    const id = setInterval(() => {
      setValue((current) => (current >= 100 ? 0 : Math.min(current + step, 100)));
    }, interval);
    return () => clearInterval(id);
  }, [step, interval]);

  return value;
}

export const GeneralDemo: FC = () => {
  const value = useRunningValue();

  return (
    <div className="not-content" style={row}>
      <CircularProgress.Root value={value} size={72}>
        <CircularProgress.Track>
          <CircularProgress.Indicator />
        </CircularProgress.Track>
        <CircularProgress.Value />
        <CircularProgress.Label>Uploading</CircularProgress.Label>
      </CircularProgress.Root>
    </div>
  );
};

export const IndeterminateDemo: FC = () => (
  <div className="not-content" style={column}>
    <div style={row}>
      <CircularProgress.Root value={null} size={20} thickness={3}>
        <CircularProgress.Track>
          <CircularProgress.Indicator />
        </CircularProgress.Track>
      </CircularProgress.Root>
      <CircularProgress.Root value={null} size={40}>
        <CircularProgress.Track>
          <CircularProgress.Indicator />
        </CircularProgress.Track>
      </CircularProgress.Root>
      <CircularProgress.Root value={null} size={72} thickness={6}>
        <CircularProgress.Track>
          <CircularProgress.Indicator />
        </CircularProgress.Track>
        <CircularProgress.Label>Loading</CircularProgress.Label>
      </CircularProgress.Root>
    </div>
    <span style={hint}>Without a value the ring is a spinner: it reports work, not progress.</span>
  </div>
);

export const SizeDemo: FC = () => (
  <div className="not-content" style={row}>
    <CircularProgress.Root value={65} size={24} thickness={3}>
      <CircularProgress.Track>
        <CircularProgress.Indicator />
      </CircularProgress.Track>
    </CircularProgress.Root>
    <CircularProgress.Root value={65} size={48}>
      <CircularProgress.Track>
        <CircularProgress.Indicator />
      </CircularProgress.Track>
      <CircularProgress.Value />
    </CircularProgress.Root>
    <CircularProgress.Root value={65} size={96} thickness={10}>
      <CircularProgress.Track>
        <CircularProgress.Indicator />
      </CircularProgress.Track>
      <CircularProgress.Value />
    </CircularProgress.Root>
  </div>
);

export const ColorDemo: FC = () => (
  <div className="not-content" style={row}>
    <CircularProgress.Root value={45} size={64}>
      <CircularProgress.Track>
        <CircularProgress.Indicator />
      </CircularProgress.Track>
      <CircularProgress.Value />
      <CircularProgress.Label>Syncing</CircularProgress.Label>
    </CircularProgress.Root>
    <CircularProgress.Root value={100} size={64} color="success">
      <CircularProgress.Track>
        <CircularProgress.Indicator />
      </CircularProgress.Track>
      <CircularProgress.Value />
      <CircularProgress.Label>Synced</CircularProgress.Label>
    </CircularProgress.Root>
    <CircularProgress.Root value={88} size={64} color="warning">
      <CircularProgress.Track>
        <CircularProgress.Indicator />
      </CircularProgress.Track>
      <CircularProgress.Value />
      <CircularProgress.Label>Quota</CircularProgress.Label>
    </CircularProgress.Root>
    <CircularProgress.Root value={100} size={64} color="danger">
      <CircularProgress.Track>
        <CircularProgress.Indicator />
      </CircularProgress.Track>
      <CircularProgress.Value />
      <CircularProgress.Label>Full</CircularProgress.Label>
    </CircularProgress.Root>
  </div>
);
