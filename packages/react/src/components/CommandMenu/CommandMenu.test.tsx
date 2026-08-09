import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CommandMenu } from './CommandMenu';

const fruits = ['Apple', 'Banana', 'Orange'];

function BasicMenu(props: { defaultOpen?: boolean }) {
  return (
    <CommandMenu.Root items={fruits} defaultOpen={props.defaultOpen ?? true}>
      <CommandMenu.Trigger>Open</CommandMenu.Trigger>
      <CommandMenu.Panel>
        <CommandMenu.Input placeholder="Search..." />
        <CommandMenu.List>
          {(item: string) => (
            <CommandMenu.Item key={item} value={item}>
              {item}
            </CommandMenu.Item>
          )}
        </CommandMenu.List>
        <CommandMenu.Empty>No results found.</CommandMenu.Empty>
      </CommandMenu.Panel>
    </CommandMenu.Root>
  );
}

describe('CommandMenu', () => {
  it('renders nothing but the trigger while closed', () => {
    render(<BasicMenu defaultOpen={false} />);
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Search...')).not.toBeInTheDocument();
  });

  it('opens the dialog from the trigger', async () => {
    render(<BasicMenu defaultOpen={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
  });

  it('renders the search input inside the dialog', () => {
    render(<BasicMenu />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
  });

  it('renders all items without interaction', () => {
    render(<BasicMenu />);
    expect(screen.getByRole('option', { name: 'Apple' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Banana' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Orange' })).toBeInTheDocument();
  });

  it('filters items based on the search query', async () => {
    render(<BasicMenu />);
    await userEvent.type(screen.getByPlaceholderText('Search...'), 'ap');
    expect(screen.getByRole('option', { name: 'Apple' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Banana' })).not.toBeInTheDocument();
  });

  it('shows the empty state when nothing matches', async () => {
    render(<BasicMenu />);
    await userEvent.type(screen.getByPlaceholderText('Search...'), 'zzz');
    expect(await screen.findByText('No results found.')).toBeInTheDocument();
  });

  it('closes when Escape is pressed', async () => {
    render(<BasicMenu />);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('fires onClick and closes when an item is selected', async () => {
    const onClick = vi.fn();
    render(
      <CommandMenu.Root items={fruits} defaultOpen>
        <CommandMenu.Panel>
          <CommandMenu.Input placeholder="Search..." />
          <CommandMenu.List>
            {(item: string) => (
              <CommandMenu.Item key={item} value={item} onClick={onClick}>
                {item}
              </CommandMenu.Item>
            )}
          </CommandMenu.List>
        </CommandMenu.Panel>
      </CommandMenu.Root>,
    );
    await userEvent.click(screen.getByRole('option', { name: 'Apple' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the menu open when closeOnSelect is false', async () => {
    render(
      <CommandMenu.Root items={fruits} defaultOpen>
        <CommandMenu.Panel>
          <CommandMenu.Input placeholder="Search..." />
          <CommandMenu.List>
            {(item: string) => (
              <CommandMenu.Item key={item} value={item} closeOnSelect={false}>
                {item}
              </CommandMenu.Item>
            )}
          </CommandMenu.List>
        </CommandMenu.Panel>
      </CommandMenu.Root>,
    );
    await userEvent.click(screen.getByRole('option', { name: 'Apple' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('honours the controlled open prop', async () => {
    const onOpenChange = vi.fn();
    render(
      <CommandMenu.Root items={fruits} open onOpenChange={onOpenChange}>
        <CommandMenu.Panel>
          <CommandMenu.Input placeholder="Search..." />
          <CommandMenu.List>
            {(item: string) => (
              <CommandMenu.Item key={item} value={item}>
                {item}
              </CommandMenu.Item>
            )}
          </CommandMenu.List>
        </CommandMenu.Panel>
      </CommandMenu.Root>,
    );
    await userEvent.click(screen.getByRole('option', { name: 'Apple' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    // Still open: the consumer owns the state.
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('applies custom className to Input', () => {
    render(
      <CommandMenu.Root defaultOpen>
        <CommandMenu.Panel>
          <CommandMenu.Input placeholder="Search..." className="custom-input" />
        </CommandMenu.Panel>
      </CommandMenu.Root>,
    );
    expect(screen.getByPlaceholderText('Search...')).toHaveClass(
      'CommandMenu-Input',
      'custom-input',
    );
  });

  it('applies custom className to Item', () => {
    render(
      <CommandMenu.Root items={fruits} defaultOpen>
        <CommandMenu.Panel>
          <CommandMenu.Input placeholder="Search..." />
          <CommandMenu.List>
            {(item: string) => (
              <CommandMenu.Item key={item} value={item} className="custom-item">
                {item}
              </CommandMenu.Item>
            )}
          </CommandMenu.List>
        </CommandMenu.Panel>
      </CommandMenu.Root>,
    );
    expect(screen.getByRole('option', { name: 'Apple' })).toHaveClass(
      'CommandMenu-Item',
      'custom-item',
    );
  });

  it('marks a disabled item with data-disabled', () => {
    render(
      <CommandMenu.Root items={fruits} defaultOpen>
        <CommandMenu.Panel>
          <CommandMenu.Input placeholder="Search..." />
          <CommandMenu.List>
            {(item: string) => (
              <CommandMenu.Item key={item} value={item} disabled={item === 'Apple'}>
                {item}
              </CommandMenu.Item>
            )}
          </CommandMenu.List>
        </CommandMenu.Panel>
      </CommandMenu.Root>,
    );
    expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute('data-disabled');
  });

  it('renders a group with its label', () => {
    render(
      <CommandMenu.Root defaultOpen>
        <CommandMenu.Panel>
          <CommandMenu.Input placeholder="Search..." />
          <CommandMenu.List>
            <CommandMenu.Group>
              <CommandMenu.GroupLabel>Fruits</CommandMenu.GroupLabel>
              <CommandMenu.Item value="apple">Apple</CommandMenu.Item>
            </CommandMenu.Group>
          </CommandMenu.List>
        </CommandMenu.Panel>
      </CommandMenu.Root>,
    );
    expect(screen.getByText('Fruits')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Apple' })).toBeInTheDocument();
  });

  it('renders a separator', () => {
    render(
      <CommandMenu.Root defaultOpen>
        <CommandMenu.Panel>
          <CommandMenu.Input placeholder="Search..." />
          <CommandMenu.List>
            <CommandMenu.Item value="a">A</CommandMenu.Item>
            <CommandMenu.Separator data-testid="sep" />
            <CommandMenu.Item value="b">B</CommandMenu.Item>
          </CommandMenu.List>
        </CommandMenu.Panel>
      </CommandMenu.Root>,
    );
    expect(screen.getByTestId('sep')).toHaveClass('CommandMenu-Separator');
  });

  it('forwards ref to the Input', () => {
    const ref = { current: null as HTMLInputElement | null };
    render(
      <CommandMenu.Root defaultOpen>
        <CommandMenu.Panel>
          <CommandMenu.Input ref={ref} placeholder="Search..." />
        </CommandMenu.Panel>
      </CommandMenu.Root>,
    );
    expect(ref.current).not.toBeNull();
    expect(ref.current?.tagName).toBe('INPUT');
  });

  it('throws when a part is rendered outside Root', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<CommandMenu.Panel />)).toThrow(
      'CommandMenu.Panel must be rendered inside CommandMenu.Root.',
    );
    spy.mockRestore();
  });
});
