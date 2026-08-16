import type { FC } from 'react';
import { Switch } from '@ontoui/react';
import { Demo } from './Demo';

export const GeneralDemo: FC = () => (
  <Demo>
    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
      <Switch.Root>
        <Switch.Thumb />
      </Switch.Root>
      Notifications
    </label>
  </Demo>
);

export const DefaultCheckedDemo: FC = () => (
  <Demo>
    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
      <Switch.Root defaultChecked>
        <Switch.Thumb />
      </Switch.Root>
      Enabled by default
    </label>
  </Demo>
);

export const DisabledDemo: FC = () => (
  <Demo>
    <label
      style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'not-allowed' }}
    >
      <Switch.Root disabled>
        <Switch.Thumb />
      </Switch.Root>
      Disabled off
    </label>
    <label
      style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'not-allowed' }}
    >
      <Switch.Root disabled defaultChecked>
        <Switch.Thumb />
      </Switch.Root>
      Disabled on
    </label>
  </Demo>
);
