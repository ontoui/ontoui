import type { FC } from 'react';
import { TextArea } from '@ontoui/react';
import { Demo } from './Demo';

export const GeneralDemo: FC = () => (
  <Demo>
    <TextArea.Root style={{ width: 360 }}>
      <TextArea.Label>Bio</TextArea.Label>
      <TextArea.Control placeholder="A few sentences about yourself" />
      <TextArea.Description>Shown on your profile.</TextArea.Description>
    </TextArea.Root>
  </Demo>
);

export const RowsDemo: FC = () => (
  <Demo>
    <TextArea.Root style={{ width: 360 }}>
      <TextArea.Label>Release notes</TextArea.Label>
      <TextArea.Control rows={6} placeholder="What changed, and why it matters" />
    </TextArea.Root>
  </Demo>
);

export const AutoResizeDemo: FC = () => (
  <Demo>
    <TextArea.Root style={{ width: 360 }}>
      <TextArea.Label>Comment</TextArea.Label>
      <TextArea.Control autoResize rows={2} maxRows={8} placeholder="Add a comment" />
      <TextArea.Description>Grows as you type, up to eight lines.</TextArea.Description>
    </TextArea.Root>
  </Demo>
);

export const InvalidDemo: FC = () => (
  <Demo>
    <TextArea.Root invalid style={{ width: 360 }}>
      <TextArea.Label>Bio</TextArea.Label>
      <TextArea.Control placeholder="A few sentences about yourself" />
      <TextArea.Error>Tell us a little about yourself.</TextArea.Error>
    </TextArea.Root>
  </Demo>
);

export const DisabledDemo: FC = () => (
  <Demo>
    <TextArea.Root disabled style={{ width: 360 }}>
      <TextArea.Label>Notes</TextArea.Label>
      <TextArea.Control defaultValue="Locked while the order is being shipped." />
    </TextArea.Root>
  </Demo>
);
