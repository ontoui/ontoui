import { useState, type FC } from 'react';
import { Callout } from '@ontoui/react';
import { Demo } from './Demo';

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
  <Demo column>
    <Callout.Root>
      <Callout.Icon>
        <InfoIcon />
      </Callout.Icon>
      <Callout.Text>
        <strong>Note.</strong> A callout draws attention to a message without interrupting the page.
        It takes an icon, a line of text, and a way to dismiss it.
      </Callout.Text>
      <Callout.Close />
    </Callout.Root>
  </Demo>
);

export const ColorsDemo: FC = () => (
  <Demo column>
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
  </Demo>
);

export const IconDemo: FC = () => (
  <Demo column>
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
  </Demo>
);

export const RichContentDemo: FC = () => (
  <Demo column>
    <Callout.Root color="warning">
      <Callout.Icon>
        <AlertIcon />
      </Callout.Icon>
      <Callout.Text>
        <strong>Heads up.</strong> Deleting a workspace also deletes every project inside it. This
        can&apos;t be undone.
      </Callout.Text>
    </Callout.Root>
  </Demo>
);

export const DismissDemo: FC = () => (
  <Demo column>
    <Callout.Root color="warning">
      <Callout.Icon>
        <AlertIcon />
      </Callout.Icon>
      <Callout.Text>Your trial ends in three days.</Callout.Text>
      <Callout.Close />
    </Callout.Root>
  </Demo>
);

export const ControlledDismissDemo: FC = () => {
  const [open, setOpen] = useState(true);

  return (
    <Demo column>
      <Callout.Root color="danger" open={open} onOpenChange={setOpen}>
        <Callout.Icon>
          <AlertIcon />
        </Callout.Icon>
        <Callout.Text>We couldn&apos;t process your payment.</Callout.Text>
        <Callout.Close />
      </Callout.Root>
    </Demo>
  );
};
