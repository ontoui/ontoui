import { useEffect, useState, type CSSProperties, type FC } from 'react';
import { Progress } from '@ontoui/react';

const column: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '20px',
  alignItems: 'stretch',
  maxWidth: '360px',
  marginBlockStart: '16px',
};

const hint: CSSProperties = {
  fontSize: '13px',
  color: '#6b7280',
};

/** A value that climbs to 100 and starts over, so the demos show a bar actually moving. */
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
    <div className="not-content" style={column}>
      <Progress.Root value={value}>
        <Progress.Label>Uploading</Progress.Label>
        <Progress.Value />
        <Progress.Track>
          <Progress.Indicator />
        </Progress.Track>
      </Progress.Root>
    </div>
  );
};

export const IndeterminateDemo: FC = () => (
  <div className="not-content" style={column}>
    <Progress.Root value={null}>
      <Progress.Label>Connecting</Progress.Label>
      <Progress.Track>
        <Progress.Indicator />
      </Progress.Track>
    </Progress.Root>
    <span style={hint}>
      No value, so the bar says only that something is running — not how far along it is.
    </span>
  </div>
);

export const ColorDemo: FC = () => (
  <div className="not-content" style={column}>
    <Progress.Root value={72}>
      <Progress.Label>Disk used</Progress.Label>
      <Progress.Value />
      <Progress.Track>
        <Progress.Indicator />
      </Progress.Track>
    </Progress.Root>
    <Progress.Root value={100} color="success">
      <Progress.Label>Backup</Progress.Label>
      <Progress.Value />
      <Progress.Track>
        <Progress.Indicator />
      </Progress.Track>
    </Progress.Root>
    <Progress.Root value={91} color="warning">
      <Progress.Label>Monthly quota</Progress.Label>
      <Progress.Value />
      <Progress.Track>
        <Progress.Indicator />
      </Progress.Track>
    </Progress.Root>
    <Progress.Root value={100} color="danger">
      <Progress.Label>Seats filled</Progress.Label>
      <Progress.Value />
      <Progress.Track>
        <Progress.Indicator />
      </Progress.Track>
    </Progress.Root>
  </div>
);

export const BoundsDemo: FC = () => (
  <div className="not-content" style={column}>
    <Progress.Root value={3} max={5} format={{ style: 'decimal' }}>
      <Progress.Label>Onboarding</Progress.Label>
      <Progress.Value>{(formatted) => `${formatted} of 5 steps`}</Progress.Value>
      <Progress.Track>
        <Progress.Indicator />
      </Progress.Track>
    </Progress.Root>
    <Progress.Root value={840} min={0} max={1024} format={{ style: 'unit', unit: 'megabyte' }}>
      <Progress.Label>Storage</Progress.Label>
      <Progress.Value>{(formatted) => `${formatted} of 1,024 MB`}</Progress.Value>
      <Progress.Track>
        <Progress.Indicator />
      </Progress.Track>
    </Progress.Root>
  </div>
);
