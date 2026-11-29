import type { FC } from 'react';
import { Button, Toast } from '@ontoui/react';
import { Demo } from './Demo';

const CheckIcon: FC = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10" />
    <path d="m8.5 12.5 2.5 2.5 4.5-5" />
  </svg>
);

const AlertIcon: FC = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10" />
    <path d="M12 7v6M12 16.5h.01" />
  </svg>
);

/** The icon a toast shows is decided by its `type`, the same field that tones it. */
const icons: Record<string, FC> = {
  success: CheckIcon,
  error: AlertIcon,
};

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
              <Toast.Close />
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

function IconToasts() {
  const { toasts, add } = Toast.useToastManager();
  return (
    <>
      <Demo>
        <Button.Root
          onClick={() =>
            add({
              type: 'success',
              title: 'Deployed',
              description: 'cordial-otter is live on production.',
            })
          }
        >
          <Button.Text>Deploy</Button.Text>
        </Button.Root>
        <Button.Root
          variant="secondary"
          onClick={() =>
            add({
              type: 'error',
              title: 'Deploy failed',
              description: 'The build step exited with code 1.',
            })
          }
        >
          <Button.Text>Deploy a broken build</Button.Text>
        </Button.Root>
      </Demo>
      <Toast.Viewport>
        {toasts.map((toast) => {
          const Icon = toast.type ? icons[toast.type] : undefined;
          return (
            <Toast.Root key={toast.id} toast={toast}>
              <Toast.Content>
                {Icon ? (
                  <Toast.Icon>
                    <Icon />
                  </Toast.Icon>
                ) : null}
                <Toast.Title>{toast.title}</Toast.Title>
                <Toast.Description>{toast.description}</Toast.Description>
                <Toast.Close />
              </Toast.Content>
            </Toast.Root>
          );
        })}
      </Toast.Viewport>
    </>
  );
}

export const IconDemo: FC = () => (
  <Toast.Provider>
    <IconToasts />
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
              description: 'report.pdf has been moved to the trash.',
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
              <Toast.Actions>
                <Toast.Action variant="primary" onClick={() => close(toast.id)}>
                  Undo
                </Toast.Action>
                <Toast.Action onClick={() => close(toast.id)}>View trash</Toast.Action>
              </Toast.Actions>
              <Toast.Close />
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
