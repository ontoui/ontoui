import type { FC } from 'react';
import { Kbd } from '@ontoui/react';
import { Demo } from './Demo';

const prose: React.CSSProperties = {
  fontSize: '14px',
  color: '#374151',
  lineHeight: 1.7,
};

const caption: React.CSSProperties = {
  fontSize: '12px',
  color: '#9ca3af',
  marginBlockEnd: '6px',
};

const column: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
};

export const GeneralDemo: FC = () => (
  <Demo gap={16}>
    <Kbd.Root>
      <Kbd.Key name="mod" />
      <Kbd.Key>K</Kbd.Key>
    </Kbd.Root>
  </Demo>
);

export const NamedKeysDemo: FC = () => (
  <Demo gap={16}>
    <Kbd.Root>
      <Kbd.Key name="mod" />
      <Kbd.Key name="shift" />
      <Kbd.Key>P</Kbd.Key>
    </Kbd.Root>
    <Kbd.Root>
      <Kbd.Key name="alt" />
      <Kbd.Key name="enter" />
    </Kbd.Root>
    <Kbd.Root>
      <Kbd.Key name="escape" />
    </Kbd.Root>
    <Kbd.Root>
      <Kbd.Key name="up" />
      <Kbd.Key name="down" />
    </Kbd.Root>
  </Demo>
);

export const PlatformDemo: FC = () => (
  <Demo gap={40}>
    <div style={column}>
      <span style={caption}>{'platform="apple"'}</span>
      <Kbd.Root platform="apple">
        <Kbd.Key name="mod" />
        <Kbd.Key name="alt" />
        <Kbd.Key name="backspace" />
      </Kbd.Root>
    </div>
    <div style={column}>
      <span style={caption}>{'platform="other"'}</span>
      <Kbd.Root platform="other">
        <Kbd.Key name="mod" />
        <Kbd.Key name="alt" />
        <Kbd.Key name="backspace" />
      </Kbd.Root>
    </div>
  </Demo>
);

export const SeparatorDemo: FC = () => (
  <Demo gap={16}>
    <Kbd.Root>
      <Kbd.Key name="mod" />
      <Kbd.Separator>+</Kbd.Separator>
      <Kbd.Key name="shift" />
      <Kbd.Separator>+</Kbd.Separator>
      <Kbd.Key>P</Kbd.Key>
    </Kbd.Root>
    <Kbd.Root>
      <Kbd.Key>G</Kbd.Key>
      <Kbd.Separator>then</Kbd.Separator>
      <Kbd.Key>P</Kbd.Key>
    </Kbd.Root>
  </Demo>
);

export const InlineDemo: FC = () => (
  <Demo>
    <p style={prose}>
      Press{' '}
      <Kbd.Root>
        <Kbd.Key name="escape" />
      </Kbd.Root>{' '}
      to close the dialog, or{' '}
      <Kbd.Root>
        <Kbd.Key name="enter" />
      </Kbd.Root>{' '}
      to confirm.
    </p>
  </Demo>
);

export const CustomKeyDemo: FC = () => (
  <Demo gap={16}>
    <Kbd.Root role="img" aria-label="Control Backtick">
      <Kbd.Key name="ctrl" />
      <Kbd.Key>`</Kbd.Key>
    </Kbd.Root>
  </Demo>
);
