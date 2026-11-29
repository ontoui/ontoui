import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toast } from './Toast';

function ToastHarness() {
  const { toasts, add } = Toast.useToastManager();
  return (
    <>
      <button onClick={() => add({ title: 'Test toast', description: 'Test description' })}>
        Show toast
      </button>
      <Toast.Viewport>
        {toasts.map((toast) => (
          <Toast.Root key={toast.id} toast={toast}>
            <Toast.Content>
              <Toast.Title>{toast.title}</Toast.Title>
              <Toast.Description>{toast.description}</Toast.Description>
              <Toast.Close>Close</Toast.Close>
            </Toast.Content>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </>
  );
}

describe('Toast', () => {
  it('renders the provider with children', () => {
    render(
      <Toast.Provider>
        <div>content</div>
      </Toast.Provider>,
    );
    expect(screen.getByText('content')).toBeInTheDocument();
  });

  it('shows toast when added via useToastManager', async () => {
    render(
      <Toast.Provider>
        <ToastHarness />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show toast' }));
    expect(await screen.findByText('Test toast')).toBeInTheDocument();
    expect(await screen.findByText('Test description')).toBeInTheDocument();
  });

  it('closes toast when close button is clicked', async () => {
    render(
      <Toast.Provider timeout={0}>
        <ToastHarness />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show toast' }));
    await screen.findByText('Test toast');
    await userEvent.click(screen.getByText('Close'));
    await waitFor(() => {
      expect(screen.queryByText('Test toast')).not.toBeInTheDocument();
    });
  });

  it('applies custom className to Root', async () => {
    function CustomHarness() {
      const { toasts, add } = Toast.useToastManager();
      return (
        <>
          <button onClick={() => add({ title: 'Custom' })}>Show</button>
          <Toast.Viewport>
            {toasts.map((toast) => (
              <Toast.Root
                key={toast.id}
                toast={toast}
                className="custom-root"
                data-testid="toast-root"
              >
                <Toast.Content>
                  <Toast.Title>{toast.title}</Toast.Title>
                  <Toast.Close>Close</Toast.Close>
                </Toast.Content>
              </Toast.Root>
            ))}
          </Toast.Viewport>
        </>
      );
    }
    render(
      <Toast.Provider>
        <CustomHarness />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    const root = await screen.findByTestId('toast-root');
    expect(root).toHaveClass('Toast-Root');
    expect(root).toHaveClass('custom-root');
  });

  it('applies custom className to Content', async () => {
    function CustomHarness() {
      const { toasts, add } = Toast.useToastManager();
      return (
        <>
          <button onClick={() => add({ description: 'Content test' })}>Show</button>
          <Toast.Viewport>
            {toasts.map((toast) => (
              <Toast.Root key={toast.id} toast={toast}>
                <Toast.Content className="custom-content" data-testid="toast-content">
                  <Toast.Description>{toast.description}</Toast.Description>
                  <Toast.Close>Close</Toast.Close>
                </Toast.Content>
              </Toast.Root>
            ))}
          </Toast.Viewport>
        </>
      );
    }
    render(
      <Toast.Provider>
        <CustomHarness />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    const content = await screen.findByTestId('toast-content');
    expect(content).toHaveClass('Toast-Content');
    expect(content).toHaveClass('custom-content');
  });

  it('applies custom className to Title', async () => {
    function CustomHarness() {
      const { toasts, add } = Toast.useToastManager();
      return (
        <>
          <button onClick={() => add({ title: 'My Title' })}>Show</button>
          <Toast.Viewport>
            {toasts.map((toast) => (
              <Toast.Root key={toast.id} toast={toast}>
                <Toast.Content>
                  <Toast.Title className="custom-title">{toast.title}</Toast.Title>
                  <Toast.Close>Close</Toast.Close>
                </Toast.Content>
              </Toast.Root>
            ))}
          </Toast.Viewport>
        </>
      );
    }
    render(
      <Toast.Provider>
        <CustomHarness />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    const title = await screen.findByText('My Title');
    expect(title).toHaveClass('Toast-Title');
    expect(title).toHaveClass('custom-title');
  });

  it('applies custom className to Description', async () => {
    function CustomHarness() {
      const { toasts, add } = Toast.useToastManager();
      return (
        <>
          <button onClick={() => add({ description: 'My Desc' })}>Show</button>
          <Toast.Viewport>
            {toasts.map((toast) => (
              <Toast.Root key={toast.id} toast={toast}>
                <Toast.Content>
                  <Toast.Description className="custom-desc">{toast.description}</Toast.Description>
                  <Toast.Close>Close</Toast.Close>
                </Toast.Content>
              </Toast.Root>
            ))}
          </Toast.Viewport>
        </>
      );
    }
    render(
      <Toast.Provider>
        <CustomHarness />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    const desc = await screen.findByText('My Desc');
    expect(desc).toHaveClass('Toast-Description');
    expect(desc).toHaveClass('custom-desc');
  });

  it('applies custom className to Close button', async () => {
    function CustomHarness() {
      const { toasts, add } = Toast.useToastManager();
      return (
        <>
          <button onClick={() => add({ description: 'close test' })}>Show</button>
          <Toast.Viewport>
            {toasts.map((toast) => (
              <Toast.Root key={toast.id} toast={toast}>
                <Toast.Content>
                  <Toast.Description>{toast.description}</Toast.Description>
                  <Toast.Close className="custom-close">Dismiss</Toast.Close>
                </Toast.Content>
              </Toast.Root>
            ))}
          </Toast.Viewport>
        </>
      );
    }
    render(
      <Toast.Provider>
        <CustomHarness />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    const closeBtn = await screen.findByText('Dismiss');
    expect(closeBtn).toHaveClass('Toast-Close');
    expect(closeBtn).toHaveClass('custom-close');
  });

  it('applies custom className to Action button', async () => {
    function CustomHarness() {
      const { toasts, add } = Toast.useToastManager();
      return (
        <>
          <button onClick={() => add({ description: 'action test' })}>Show</button>
          <Toast.Viewport>
            {toasts.map((toast) => (
              <Toast.Root key={toast.id} toast={toast}>
                <Toast.Content>
                  <Toast.Description>{toast.description}</Toast.Description>
                  <Toast.Action className="custom-action">Undo</Toast.Action>
                  <Toast.Close>Close</Toast.Close>
                </Toast.Content>
              </Toast.Root>
            ))}
          </Toast.Viewport>
        </>
      );
    }
    render(
      <Toast.Provider>
        <CustomHarness />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    const actionBtn = await screen.findByRole('button', { name: 'Undo' });
    expect(actionBtn).toHaveClass('Toast-Action');
    expect(actionBtn).toHaveClass('custom-action');
  });

  it('renders an icon in the toast', async () => {
    function IconHarness() {
      const { toasts, add } = Toast.useToastManager();
      return (
        <>
          <button onClick={() => add({ type: 'success', title: 'Deployed' })}>Show</button>
          <Toast.Viewport>
            {toasts.map((toast) => (
              <Toast.Root key={toast.id} toast={toast} data-testid="toast-root">
                <Toast.Content>
                  <Toast.Icon className="custom-icon" data-testid="toast-icon">
                    <svg />
                  </Toast.Icon>
                  <Toast.Title>{toast.title}</Toast.Title>
                  <Toast.Close />
                </Toast.Content>
              </Toast.Root>
            ))}
          </Toast.Viewport>
        </>
      );
    }
    render(
      <Toast.Provider>
        <IconHarness />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    const icon = await screen.findByTestId('toast-icon');
    expect(icon).toHaveClass('Toast-Icon');
    expect(icon).toHaveClass('custom-icon');
    // The icon is decorative — the title carries the message.
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    // The type reaches the root, which is what tones the icon.
    expect(screen.getByTestId('toast-root')).toHaveAttribute('data-type', 'success');
  });

  it('renders several actions in an actions row', async () => {
    const onUndo = vi.fn();
    function ActionsHarness() {
      const { toasts, add } = Toast.useToastManager();
      return (
        <>
          <button onClick={() => add({ title: 'File deleted' })}>Show</button>
          <Toast.Viewport>
            {toasts.map((toast) => (
              <Toast.Root key={toast.id} toast={toast}>
                <Toast.Content>
                  <Toast.Title>{toast.title}</Toast.Title>
                  <Toast.Actions className="custom-actions" data-testid="toast-actions">
                    <Toast.Action variant="primary" onClick={onUndo}>
                      Undo
                    </Toast.Action>
                    <Toast.Action>View trash</Toast.Action>
                  </Toast.Actions>
                  <Toast.Close />
                </Toast.Content>
              </Toast.Root>
            ))}
          </Toast.Viewport>
        </>
      );
    }
    render(
      <Toast.Provider>
        <ActionsHarness />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    const actions = await screen.findByTestId('toast-actions');
    expect(actions).toHaveClass('Toast-Actions');
    expect(actions).toHaveClass('custom-actions');

    const undo = screen.getByRole('button', { name: 'Undo' });
    expect(undo).toHaveClass('Toast-Action_variant_primary');
    expect(screen.getByRole('button', { name: 'View trash' })).toHaveClass(
      'Toast-Action_variant_secondary',
    );

    await userEvent.click(undo);
    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it('gives the close button an icon and an accessible name of its own', async () => {
    function DefaultCloseHarness() {
      const { toasts, add } = Toast.useToastManager();
      return (
        <>
          <button onClick={() => add({ title: 'Saved' })}>Show</button>
          <Toast.Viewport>
            {toasts.map((toast) => (
              <Toast.Root key={toast.id} toast={toast}>
                <Toast.Content>
                  <Toast.Title>{toast.title}</Toast.Title>
                  <Toast.Close />
                </Toast.Content>
              </Toast.Root>
            ))}
          </Toast.Viewport>
        </>
      );
    }
    render(
      <Toast.Provider timeout={0}>
        <DefaultCloseHarness />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    // Base UI hides the close button from the a11y tree until the viewport is focused — the
    // live region announces the toast itself — so the label is read directly rather than by role.
    const close = await screen.findByLabelText('Close');
    expect(close.innerHTML).toContain('<svg');

    await userEvent.click(close);
    await waitFor(() => {
      expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    });
  });

  it('forwards ref to Root', async () => {
    const ref = { current: null as HTMLDivElement | null };
    function RefHarness() {
      const { toasts, add } = Toast.useToastManager();
      return (
        <>
          <button onClick={() => add({ title: 'Ref test' })}>Show</button>
          <Toast.Viewport>
            {toasts.map((toast) => (
              <Toast.Root key={toast.id} toast={toast} ref={ref}>
                <Toast.Content>
                  <Toast.Title>{toast.title}</Toast.Title>
                  <Toast.Close>Close</Toast.Close>
                </Toast.Content>
              </Toast.Root>
            ))}
          </Toast.Viewport>
        </>
      );
    }
    render(
      <Toast.Provider>
        <RefHarness />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    await screen.findByText('Ref test');
    expect(ref.current).toBeInstanceOf(HTMLElement);
  });
});
