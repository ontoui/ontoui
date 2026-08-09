import type { FC } from 'react';
import { Button } from '@ontoui/react';
import type { ButtonVariant } from '@ontoui/react';

const variants: ButtonVariant[] = ['primary', 'secondary'];

const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const row: React.CSSProperties = {
  display: 'flex',
  gap: '12px',
  flexWrap: 'wrap',
  alignItems: 'center',
  marginBlockStart: '16px',
};

const PlusIcon: FC = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const GeneralDemo: FC = () => (
  <div className="not-content" style={row}>
    <Button.Root>
      <Button.Text>Button</Button.Text>
    </Button.Root>
  </div>
);

export const VariantDemo: FC = () => (
  <div className="not-content" style={row}>
    {variants.map((v) => (
      <Button.Root key={v} variant={v}>
        <Button.Text>{label(v)}</Button.Text>
      </Button.Root>
    ))}
  </div>
);

export const IconDemo: FC = () => (
  <div className="not-content" style={row}>
    {variants.map((v) => (
      <Button.Root key={v} variant={v}>
        <Button.Icon>
          <PlusIcon />
        </Button.Icon>
        <Button.Text>Add Item</Button.Text>
      </Button.Root>
    ))}
  </div>
);

export const IconOnlyDemo: FC = () => (
  <div className="not-content" style={row}>
    {variants.map((v) => (
      <Button.Root key={v} variant={v} aria-label="Add item">
        <Button.Icon>
          <PlusIcon />
        </Button.Icon>
      </Button.Root>
    ))}
  </div>
);

export const DisabledDemo: FC = () => (
  <div className="not-content" style={row}>
    {variants.map((v) => (
      <Button.Root key={v} variant={v} disabled>
        <Button.Text>{label(v)}</Button.Text>
      </Button.Root>
    ))}
  </div>
);
