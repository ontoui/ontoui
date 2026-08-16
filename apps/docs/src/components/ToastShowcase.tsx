import type { FC } from 'react';
import { Button, Toast } from '@ontoui/react';
import { Demo } from './Demo';

function GeneralToasts() {
  const { toasts, add } = Toast.useToastManager();
  return (
    <>
      <Demo>
        <Button.Root
          onClick={() => add({ title: 'Heads up!', description: 'Your changes have been saved.' })}
        >
          <Button.Text>Show toast</Button.Text>
        </Button.Root>
      </Demo>
      <Toast.Viewport>
        {toasts.map((toast) => (
          <Toast.Root key={toast.id} toast={toast}>
            <Toast.Content>
              <Toast.Title>{toast.title}</Toast.Title>
              <Toast.Description>{toast.description}</Toast.Description>
              <Toast.Close>✕</Toast.Close>
            </Toast.Content>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </>
  );
}

export const GeneralDemo: FC = () => (
  <Toast.Provider>
    <GeneralToasts />
  </Toast.Provider>
);

function ActionToasts() {
  const { toasts, add, close } = Toast.useToastManager();
  return (
    <>
      <Demo>
        <Button.Root
          onClick={() =>
            add({
              title: 'File deleted',
              description: 'report.pdf has been removed.',
            })
          }
        >
          <Button.Text>Delete file</Button.Text>
        </Button.Root>
      </Demo>
      <Toast.Viewport>
        {toasts.map((toast) => (
          <Toast.Root key={toast.id} toast={toast}>
            <Toast.Content>
              <Toast.Title>{toast.title}</Toast.Title>
              <Toast.Description>{toast.description}</Toast.Description>
              <Toast.Action onClick={() => close(toast.id)}>Undo</Toast.Action>
              <Toast.Close>✕</Toast.Close>
            </Toast.Content>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </>
  );
}

export const ActionDemo: FC = () => (
  <Toast.Provider>
    <ActionToasts />
  </Toast.Provider>
);
