import type { FC } from 'react';
import { TextField } from '@ontoui/react';
import { Demo } from './Demo';

export const GeneralDemo: FC = () => (
  <Demo>
    <TextField.Root style={{ width: 280 }}>
      <TextField.Label>Email</TextField.Label>
      <TextField.Control type="email" placeholder="you@example.com" />
      <TextField.Description>We&apos;ll never share your email.</TextField.Description>
    </TextField.Root>
  </Demo>
);

export const InvalidDemo: FC = () => (
  <Demo>
    <TextField.Root invalid style={{ width: 280 }}>
      <TextField.Label>Username</TextField.Label>
      <TextField.Control placeholder="Enter username" />
      <TextField.Error>Username is required.</TextField.Error>
    </TextField.Root>
  </Demo>
);

export const AnimatedPlaceholderDemo: FC = () => (
  <Demo>
    <TextField.Root style={{ width: 320 }}>
      <TextField.Label>Search reports</TextField.Label>
      <TextField.AnimatedPlaceholder
        prefix="Try: "
        examples={['March expenses', 'unpaid invoices', 'headcount by team']}
      />
      <TextField.Control placeholder="Search reports" />
    </TextField.Root>
  </Demo>
);

export const DisabledDemo: FC = () => (
  <Demo>
    <TextField.Root disabled style={{ width: 280 }}>
      <TextField.Label>Read-only field</TextField.Label>
      <TextField.Control placeholder="Disabled input" />
    </TextField.Root>
  </Demo>
);
