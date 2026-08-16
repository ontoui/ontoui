import { useState, type CSSProperties, type FC } from 'react';
import { XYPad, type XYPadValue } from '@ontoui/react';
import { Demo } from './Demo';

const pad: CSSProperties = {
  width: '220px',
};

export const GeneralDemo: FC = () => (
  <Demo gap={24}>
    <XYPad.Root defaultValue={{ x: 50, y: 50 }} style={pad}>
      <XYPad.Label>Focal point</XYPad.Label>
      <XYPad.Value />
      <XYPad.Control>
        <XYPad.Grid />
        <XYPad.Thumb />
      </XYPad.Control>
    </XYPad.Root>
  </Demo>
);

export const ShadowDemo: FC = () => {
  const [offset, setOffset] = useState<XYPadValue>({ x: 8, y: 12 });

  return (
    <Demo gap={24}>
      <XYPad.Root
        value={offset}
        onValueChange={setOffset}
        minX={-24}
        maxX={24}
        minY={-24}
        maxY={24}
        yDirection="down"
        style={pad}
      >
        <XYPad.Label>Shadow offset</XYPad.Label>
        <XYPad.Value>{(value) => `${value.x}px, ${value.y}px`}</XYPad.Value>
        <XYPad.Control>
          <XYPad.Grid columns={6} rows={6} />
          <XYPad.Thumb xLabel="Horizontal offset" yLabel="Vertical offset" />
        </XYPad.Control>
      </XYPad.Root>
      <div
        style={{
          width: '160px',
          height: '160px',
          borderRadius: '12px',
          backgroundColor: '#ffffff',
          border: '1px solid #e5e7eb',
          boxShadow: `${offset.x}px ${offset.y}px 24px rgb(0 0 0 / 0.25)`,
        }}
      />
    </Demo>
  );
};

export const SnapDemo: FC = () => (
  <Demo gap={24}>
    <XYPad.Root defaultValue={{ x: 30, y: 70 }} stepX={10} stepY={10} style={pad}>
      <XYPad.Label>Position</XYPad.Label>
      <XYPad.Value />
      <XYPad.Control>
        <XYPad.Grid columns={10} rows={10} />
        <XYPad.Thumb />
      </XYPad.Control>
    </XYPad.Root>
  </Demo>
);

export const DisabledDemo: FC = () => (
  <Demo gap={24}>
    <XYPad.Root defaultValue={{ x: 40, y: 60 }} disabled style={pad}>
      <XYPad.Label>Focal point</XYPad.Label>
      <XYPad.Value />
      <XYPad.Control>
        <XYPad.Grid />
        <XYPad.Thumb />
      </XYPad.Control>
    </XYPad.Root>
  </Demo>
);
