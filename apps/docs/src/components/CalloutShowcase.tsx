import type { FC } from 'react';
import { Callout } from '@ontoui/react';

const stack: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  marginBlockStart: '16px',
};

const InfoIcon: FC = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4M12 8h.01" />
  </svg>
);

const AlertIcon: FC = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
  </svg>
);

export const GeneralDemo: FC = () => (
  <div className="not-content" style={stack}>
    <Callout.Root>
      <Callout.Text>Changes are saved automatically as you type.</Callout.Text>
    </Callout.Root>
  </div>
);

export const ColorsDemo: FC = () => (
  <div className="not-content" style={stack}>
    <Callout.Root>
      <Callout.Text>Changes are saved automatically as you type.</Callout.Text>
    </Callout.Root>
    <Callout.Root color="success">
      <Callout.Text>Your profile has been published.</Callout.Text>
    </Callout.Root>
    <Callout.Root color="warning">
      <Callout.Text>Your trial ends in three days.</Callout.Text>
    </Callout.Root>
    <Callout.Root color="danger">
      <Callout.Text>We couldn&apos;t process your payment.</Callout.Text>
    </Callout.Root>
  </div>
);

export const IconDemo: FC = () => (
  <div className="not-content" style={stack}>
    <Callout.Root>
      <Callout.Icon>
        <InfoIcon />
      </Callout.Icon>
      <Callout.Text>Changes are saved automatically as you type.</Callout.Text>
    </Callout.Root>
    <Callout.Root color="danger">
      <Callout.Icon>
        <AlertIcon />
      </Callout.Icon>
      <Callout.Text>
        We couldn&apos;t process your payment. Update your card to keep your subscription active, or
        your workspace will be paused at the end of the billing period.
      </Callout.Text>
    </Callout.Root>
  </div>
);

export const RichContentDemo: FC = () => (
  <div className="not-content" style={stack}>
    <Callout.Root color="warning">
      <Callout.Icon>
        <AlertIcon />
      </Callout.Icon>
      <Callout.Text>
        <strong>Heads up.</strong> Deleting a workspace also deletes every project inside it. This
        can&apos;t be undone.
      </Callout.Text>
    </Callout.Root>
  </div>
);
