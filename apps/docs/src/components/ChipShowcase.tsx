import type { FC } from 'react';
import { Chip } from '@ontoui/react';

const row: React.CSSProperties = {
  display: 'flex',
  gap: '12px',
  flexWrap: 'wrap',
  alignItems: 'center',
  marginBlockStart: '16px',
};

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
  <div className="not-content" style={row}>
    <Chip.Root>
      <Chip.Text>Design</Chip.Text>
    </Chip.Root>
  </div>
);

export const ColorsDemo: FC = () => (
  <div className="not-content" style={row}>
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
  </div>
);

export const IconDemo: FC = () => (
  <div className="not-content" style={row}>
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
  </div>
);

export const IconOnlyDemo: FC = () => (
  <div className="not-content" style={row}>
    <Chip.Root color="success" role="img" aria-label="Published">
      <Chip.Icon>
        <CheckIcon />
      </Chip.Icon>
    </Chip.Root>
  </div>
);
