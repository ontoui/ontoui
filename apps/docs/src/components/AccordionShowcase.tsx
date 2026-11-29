import type { FC } from 'react';
import { Accordion } from '@ontoui/react';
import { Demo } from './Demo';

const icon = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const BoxIcon: FC = () => (
  <svg {...icon}>
    <path d="M21 8v13H3V8M1 3h22v5H1zM10 12h4" />
  </svg>
);

const CreditCardIcon: FC = () => (
  <svg {...icon}>
    <rect x="1" y="4" width="22" height="16" rx="2" />
    <path d="M1 10h22" />
  </svg>
);

const LifeBuoyIcon: FC = () => (
  <svg {...icon}>
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="4" />
    <path d="M4.93 4.93l4.24 4.24M14.83 14.83l4.24 4.24M14.83 9.17l4.24-4.24M9.17 14.83l-4.24 4.24" />
  </svg>
);

export const GeneralDemo: FC = () => (
  <Demo>
    <Accordion.Root style={{ width: '360px' }}>
      <Accordion.Item value="item1">
        <Accordion.Header>
          <Accordion.Trigger>What is OntoUI?</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion.PanelContent>
            OntoUI is a React component library built on Base UI primitives with a clean design
            system.
          </Accordion.PanelContent>
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="item2">
        <Accordion.Header>
          <Accordion.Trigger>How do I get started?</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion.PanelContent>
            Install the package with <code>pnpm add @ontoui/react</code> and import the components
            you need.
          </Accordion.PanelContent>
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="item3">
        <Accordion.Header>
          <Accordion.Trigger>Can I theme it?</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion.PanelContent>
            Yes. Every part takes a <code>className</code>, and the styles are plain CSS Modules.
          </Accordion.PanelContent>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion.Root>
  </Demo>
);

export const MultipleDemo: FC = () => (
  <Demo>
    <Accordion.Root multiple style={{ width: '360px' }}>
      <Accordion.Item value="item1">
        <Accordion.Header>
          <Accordion.Trigger>Section A</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion.PanelContent>Content for section A.</Accordion.PanelContent>
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="item2">
        <Accordion.Header>
          <Accordion.Trigger>Section B</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion.PanelContent>Content for section B.</Accordion.PanelContent>
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="item3">
        <Accordion.Header>
          <Accordion.Trigger>Section C</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion.PanelContent>Content for section C.</Accordion.PanelContent>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion.Root>
  </Demo>
);

export const DisabledDemo: FC = () => (
  <Demo>
    <Accordion.Root style={{ width: '360px' }}>
      <Accordion.Item value="item1">
        <Accordion.Header>
          <Accordion.Trigger>Available section</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion.PanelContent>This section is available.</Accordion.PanelContent>
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="item2" disabled>
        <Accordion.Header>
          <Accordion.Trigger>Disabled section</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion.PanelContent>This section is disabled.</Accordion.PanelContent>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion.Root>
  </Demo>
);

export const IconDemo: FC = () => (
  <Demo>
    <Accordion.Root style={{ width: '360px' }}>
      <Accordion.Item value="shipping">
        <Accordion.Header>
          <Accordion.Trigger>
            <Accordion.Icon>
              <BoxIcon />
            </Accordion.Icon>
            Shipping
          </Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion.PanelContent>
            Orders ship within two business days, and tracking arrives by email.
          </Accordion.PanelContent>
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="payment">
        <Accordion.Header>
          <Accordion.Trigger>
            <Accordion.Icon>
              <CreditCardIcon />
            </Accordion.Icon>
            Payment
          </Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion.PanelContent>
            We take all major cards. Your card is charged when the order ships.
          </Accordion.PanelContent>
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="support">
        <Accordion.Header>
          <Accordion.Trigger>
            <Accordion.Icon>
              <LifeBuoyIcon />
            </Accordion.Icon>
            Support
          </Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion.PanelContent>
            Reach the team any weekday, and expect an answer the same day.
          </Accordion.PanelContent>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion.Root>
  </Demo>
);
