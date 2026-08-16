import type { FC } from 'react';
import { Tabs } from '@ontoui/react';
import { Demo } from './Demo';

export const GeneralDemo: FC = () => (
  <Demo>
    <Tabs.Root defaultValue="overview">
      <Tabs.List>
        <Tabs.Tab value="overview">Overview</Tabs.Tab>
        <Tabs.Tab value="projects">Projects</Tabs.Tab>
        <Tabs.Tab value="account">Account</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="overview">Workspace stats and activity.</Tabs.Panel>
      <Tabs.Panel value="projects">All your active projects.</Tabs.Panel>
      <Tabs.Panel value="account">Profile and billing settings.</Tabs.Panel>
    </Tabs.Root>
  </Demo>
);

export const VerticalDemo: FC = () => (
  <Demo>
    <Tabs.Root defaultValue="overview" orientation="vertical">
      <Tabs.List>
        <Tabs.Tab value="overview">Overview</Tabs.Tab>
        <Tabs.Tab value="projects">Projects</Tabs.Tab>
        <Tabs.Tab value="account">Account</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="overview">Workspace stats and activity.</Tabs.Panel>
      <Tabs.Panel value="projects">All your active projects.</Tabs.Panel>
      <Tabs.Panel value="account">Profile and billing settings.</Tabs.Panel>
    </Tabs.Root>
  </Demo>
);

export const DisabledDemo: FC = () => (
  <Demo>
    <Tabs.Root defaultValue="overview">
      <Tabs.List>
        <Tabs.Tab value="overview">Overview</Tabs.Tab>
        <Tabs.Tab value="projects" disabled>
          Projects
        </Tabs.Tab>
        <Tabs.Tab value="account">Account</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="overview">Workspace stats and activity.</Tabs.Panel>
      <Tabs.Panel value="projects">All your active projects.</Tabs.Panel>
      <Tabs.Panel value="account">Profile and billing settings.</Tabs.Panel>
    </Tabs.Root>
  </Demo>
);
