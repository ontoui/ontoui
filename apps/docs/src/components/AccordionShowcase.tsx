import type { FC } from 'react';
import { Accordion } from '@ontoui/react';
import { Demo } from './Demo';

export const GeneralDemo: FC = () => (
  <Demo>
    <Accordion.Root style={{ width: '360px' }}>
      <Accordion.Item value="item1">
        <Accordion.Header>
          <Accordion.Trigger>What is OntoUI?</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion.PanelContent>
            OntoUI is a React component library built on Base UI primitives with a clean, accessible
            design system.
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
          <Accordion.Trigger>Is it accessible?</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion.PanelContent>
            Yes. All components follow WAI-ARIA patterns and are keyboard navigable.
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
