import type { FC } from 'react';
import { Chip } from '@ontoui/react';
import { Demo } from './Demo';

const CheckIcon: FC = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

export const GeneralDemo: FC = () => (
  <Demo>
    <Chip.Root>
      <Chip.Text>Design</Chip.Text>
    </Chip.Root>
  </Demo>
);

export const ColorsDemo: FC = () => (
  <Demo>
    <Chip.Root>
      <Chip.Text>Draft</Chip.Text>
    </Chip.Root>
    <Chip.Root color="success">
      <Chip.Text>Published</Chip.Text>
    </Chip.Root>
    <Chip.Root color="warning">
      <Chip.Text>Expiring</Chip.Text>
    </Chip.Root>
    <Chip.Root color="danger">
      <Chip.Text>Failed</Chip.Text>
    </Chip.Root>
  </Demo>
);

export const IconDemo: FC = () => (
  <Demo>
    <Chip.Root color="success">
      <Chip.Icon>
        <CheckIcon />
      </Chip.Icon>
      <Chip.Text>Published</Chip.Text>
    </Chip.Root>
    <Chip.Root color="success">
      <Chip.Text>Published</Chip.Text>
      <Chip.Icon>
        <CheckIcon />
      </Chip.Icon>
    </Chip.Root>
  </Demo>
);

export const IconOnlyDemo: FC = () => (
  <Demo>
    <Chip.Root color="success" role="img" aria-label="Published">
      <Chip.Icon>
        <CheckIcon />
      </Chip.Icon>
    </Chip.Root>
  </Demo>
);
