import type { FC } from 'react';
import { Popover } from '@ontoui/react';
import { Demo } from './Demo';

export const GeneralDemo: FC = () => (
  <Demo>
    <Popover.Root>
      <Popover.Trigger>Open popover</Popover.Trigger>
      <Popover.Popup>
        <Popover.Title>Popover title</Popover.Title>
        <Popover.Description>This is a popover anchored to the trigger button.</Popover.Description>
        <Popover.Close>Close</Popover.Close>
      </Popover.Popup>
    </Popover.Root>
  </Demo>
);

export const SideDemo: FC = () => (
  <Demo>
    {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
      <Popover.Root key={side}>
        <Popover.Trigger>{side}</Popover.Trigger>
        <Popover.Popup side={side}>
          <Popover.Title>Opens on {side}</Popover.Title>
          <Popover.Close>Close</Popover.Close>
        </Popover.Popup>
      </Popover.Root>
    ))}
  </Demo>
);
