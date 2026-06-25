import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CommandMenu } from './CommandMenu';

const fruits = ['Apple', 'Banana', 'Orange'];

function BasicMenu() {
  return (
    <CommandMenu.Root items={fruits}>
      <CommandMenu.Input placeholder="Search..." />
      <CommandMenu.List>
        {(item: string) => (
          <CommandMenu.Item key={item} value={item}>
            {item}
          </CommandMenu.Item>
        )}
      </CommandMenu.List>
      <CommandMenu.Empty>No results found.</CommandMenu.Empty>
    </CommandMenu.Root>
  );
}

describe('CommandMenu', () => {
  it('renders the search input', () => {
    render(<BasicMenu />);
    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
  });

  it('renders all items inline without interaction', () => {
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

  it('fires onClick when an item is selected', async () => {
    const onClick = vi.fn();
    render(
      <CommandMenu.Root items={fruits}>
        <CommandMenu.Input placeholder="Search..." />
        <CommandMenu.List>
          {(item: string) => (
            <CommandMenu.Item key={item} value={item} onClick={onClick}>
              {item}
            </CommandMenu.Item>
          )}
        </CommandMenu.List>
      </CommandMenu.Root>,
    );
    await userEvent.click(screen.getByRole('option', { name: 'Apple' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('applies custom className to Input', () => {
    render(
      <CommandMenu.Root>
        <CommandMenu.Input placeholder="Search..." className="custom-input" />
      </CommandMenu.Root>,
    );
    expect(screen.getByPlaceholderText('Search...')).toHaveClass(
      'CommandMenu-Input',
      'custom-input',
    );
  });

  it('applies custom className to Item', () => {
    render(
      <CommandMenu.Root items={fruits}>
        <CommandMenu.Input placeholder="Search..." />
        <CommandMenu.List>
          {(item: string) => (
            <CommandMenu.Item key={item} value={item} className="custom-item">
              {item}
            </CommandMenu.Item>
          )}
        </CommandMenu.List>
      </CommandMenu.Root>,
    );
    expect(screen.getByRole('option', { name: 'Apple' })).toHaveClass(
      'CommandMenu-Item',
      'custom-item',
    );
  });

  it('marks a disabled item with data-disabled', () => {
    render(
      <CommandMenu.Root items={fruits}>
        <CommandMenu.Input placeholder="Search..." />
        <CommandMenu.List>
          {(item: string) => (
            <CommandMenu.Item key={item} value={item} disabled={item === 'Apple'}>
              {item}
            </CommandMenu.Item>
          )}
        </CommandMenu.List>
      </CommandMenu.Root>,
    );
    expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute('data-disabled');
  });

  it('renders a group with its label', () => {
    render(
      <CommandMenu.Root>
        <CommandMenu.Input placeholder="Search..." />
        <CommandMenu.List>
          <CommandMenu.Group>
            <CommandMenu.GroupLabel>Fruits</CommandMenu.GroupLabel>
            <CommandMenu.Item value="apple">Apple</CommandMenu.Item>
          </CommandMenu.Group>
        </CommandMenu.List>
      </CommandMenu.Root>,
    );
    expect(screen.getByText('Fruits')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Apple' })).toBeInTheDocument();
  });

  it('renders a separator', () => {
    render(
      <CommandMenu.Root>
        <CommandMenu.Input placeholder="Search..." />
        <CommandMenu.List>
          <CommandMenu.Item value="a">A</CommandMenu.Item>
          <CommandMenu.Separator data-testid="sep" />
          <CommandMenu.Item value="b">B</CommandMenu.Item>
        </CommandMenu.List>
      </CommandMenu.Root>,
    );
    expect(screen.getByTestId('sep')).toHaveClass('CommandMenu-Separator');
  });

  it('forwards ref to the Input', () => {
    const ref = { current: null as HTMLInputElement | null };
    render(
      <CommandMenu.Root>
        <CommandMenu.Input ref={ref} placeholder="Search..." />
      </CommandMenu.Root>,
    );
    expect(ref.current).not.toBeNull();
    expect(ref.current?.tagName).toBe('INPUT');
  });
});
