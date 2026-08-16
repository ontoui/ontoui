import type { FC } from 'react';
import { NumberField } from '@ontoui/react';
import { Demo } from './Demo';

export const GeneralDemo: FC = () => (
  <Demo>
    <NumberField.Root defaultValue={1} style={{ width: '200px' }}>
      <NumberField.Label>Quantity</NumberField.Label>
      <NumberField.Group>
        <NumberField.Decrement />
        <NumberField.Input />
        <NumberField.Increment />
      </NumberField.Group>
    </NumberField.Root>
  </Demo>
);

export const RangeDemo: FC = () => (
  <Demo>
    <NumberField.Root defaultValue={10} min={0} max={100} step={5} style={{ width: '200px' }}>
      <NumberField.Label>Discount</NumberField.Label>
      <NumberField.Group>
        <NumberField.Decrement />
        <NumberField.Input />
        <NumberField.Increment />
      </NumberField.Group>
      <NumberField.Description>0–100, in steps of 5.</NumberField.Description>
    </NumberField.Root>
  </Demo>
);

export const FormatDemo: FC = () => (
  <Demo>
    <NumberField.Root
      defaultValue={1200}
      step={100}
      locale="en-US"
      format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
      style={{ width: '200px' }}
    >
      <NumberField.Label>Budget</NumberField.Label>
      <NumberField.Group>
        <NumberField.Decrement />
        <NumberField.Input />
        <NumberField.Increment />
      </NumberField.Group>
    </NumberField.Root>

    <NumberField.Root
      defaultValue={0.15}
      step={0.01}
      locale="en-US"
      format={{ style: 'percent' }}
      style={{ width: '200px' }}
    >
      <NumberField.Label>Tip</NumberField.Label>
      <NumberField.Group>
        <NumberField.Decrement />
        <NumberField.Input />
        <NumberField.Increment />
      </NumberField.Group>
    </NumberField.Root>
  </Demo>
);

export const ScrubDemo: FC = () => (
  <Demo>
    <NumberField.Root defaultValue={24} style={{ width: '200px' }}>
      <NumberField.ScrubArea>
        <NumberField.Label>Font size</NumberField.Label>
      </NumberField.ScrubArea>
      <NumberField.Group>
        <NumberField.Decrement />
        <NumberField.Input />
        <NumberField.Increment />
      </NumberField.Group>
      <NumberField.Description>
        Drag the label sideways to change the value.
      </NumberField.Description>
    </NumberField.Root>
  </Demo>
);

export const InvalidDemo: FC = () => (
  <Demo>
    <NumberField.Root invalid defaultValue={0} min={1} style={{ width: '200px' }}>
      <NumberField.Label>Seats</NumberField.Label>
      <NumberField.Group>
        <NumberField.Decrement />
        <NumberField.Input />
        <NumberField.Increment />
      </NumberField.Group>
      <NumberField.Error>Book at least one seat.</NumberField.Error>
    </NumberField.Root>
  </Demo>
);

export const DisabledDemo: FC = () => (
  <Demo>
    <NumberField.Root disabled defaultValue={5} style={{ width: '200px' }}>
      <NumberField.Label>Licences</NumberField.Label>
      <NumberField.Group>
        <NumberField.Decrement />
        <NumberField.Input />
        <NumberField.Increment />
      </NumberField.Group>
    </NumberField.Root>
  </Demo>
);
