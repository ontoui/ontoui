import type { FC } from 'react';
import { Slider } from '@ontoui/react';
import { Demo } from './Demo';

export const GeneralDemo: FC = () => (
  <Demo>
    <Slider.Root defaultValue={50} style={{ width: '280px' }}>
      <Slider.Label>Volume</Slider.Label>
      <Slider.Value />
      <Slider.Control>
        <Slider.Track>
          <Slider.Indicator />
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  </Demo>
);

export const RangeDemo: FC = () => (
  <Demo>
    <Slider.Root defaultValue={[20, 80]} style={{ width: '280px' }}>
      <Slider.Label>Price range</Slider.Label>
      <Slider.Control>
        <Slider.Track>
          <Slider.Indicator />
          <Slider.Thumb index={0} />
          <Slider.Thumb index={1} />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  </Demo>
);

export const VerticalDemo: FC = () => (
  <Demo>
    <Slider.Root defaultValue={60} orientation="vertical" style={{ height: '200px' }}>
      <Slider.Label>Volume</Slider.Label>
      <Slider.Value />
      <Slider.Control>
        <Slider.Track>
          <Slider.Indicator />
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  </Demo>
);

export const DisabledDemo: FC = () => (
  <Demo>
    <Slider.Root defaultValue={40} disabled style={{ width: '280px' }}>
      <Slider.Label>Brightness</Slider.Label>
      <Slider.Value />
      <Slider.Control>
        <Slider.Track>
          <Slider.Indicator />
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  </Demo>
);
