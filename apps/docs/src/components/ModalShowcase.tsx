import type { FC } from 'react';
import { Modal } from '@ontoui/react';
import { Demo } from './Demo';

export const GeneralDemo: FC = () => (
  <Demo>
    <Modal.Root>
      <Modal.Trigger>Open modal</Modal.Trigger>
      <Modal.Panel>
        <Modal.Title>Modal title</Modal.Title>
        <Modal.Description>
          This is a modal dialog. Press Escape or click the button to close it.
        </Modal.Description>
        <Modal.Close>Close</Modal.Close>
      </Modal.Panel>
    </Modal.Root>
  </Demo>
);
