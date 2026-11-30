import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Select } from './Select';

function BasicSelect() {
  return (
    <Select.Root>
      <Select.Label>Fruit</Select.Label>
      <Select.Trigger placeholder="Choose a fruit" />
      <Select.Popup>
        <Select.Item value="apple">Apple</Select.Item>
        <Select.Item value="banana">Banana</Select.Item>
        <Select.Item value="orange">Orange</Select.Item>
      </Select.Popup>
    </Select.Root>
  );
}

const fruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'orange', label: 'Orange' },
];

function LabelledSelect({ defaultValue }: { defaultValue?: string }) {
  return (
    <Select.Root defaultValue={defaultValue} items={fruits}>
      <Select.Trigger placeholder="Choose a fruit" />
      <Select.Popup>
        {fruits.map((fruit) => (
          <Select.Item key={fruit.value} value={fruit.value}>
            {fruit.label}
          </Select.Item>
        ))}
      </Select.Popup>
    </Select.Root>
  );
}

describe('Select', () => {
  it('renders trigger', () => {
    render(<BasicSelect />);
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('renders label', () => {
    render(<BasicSelect />);
    expect(screen.getByText('Fruit')).toBeInTheDocument();
  });

  it('shows placeholder when no value is selected', () => {
    render(<BasicSelect />);
    expect(screen.getByText('Choose a fruit')).toBeInTheDocument();
  });

  it('opens popup when trigger is clicked', async () => {
    render(<BasicSelect />);
    await userEvent.click(screen.getByRole('combobox'));
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
  });

  it('renders items in the popup', async () => {
    render(<BasicSelect />);
    await userEvent.click(screen.getByRole('combobox'));
    expect(await screen.findByRole('option', { name: 'Apple' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Banana' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Orange' })).toBeInTheDocument();
  });

  it('closes popup after selecting an item', async () => {
    render(<BasicSelect />);
    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.click(await screen.findByRole('option', { name: 'Apple' }));
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  it('shows the label of the default value before the popup has ever opened', () => {
    render(<LabelledSelect defaultValue="banana" />);
    expect(screen.getByRole('combobox')).toHaveTextContent('Banana');
  });

  it('shows the label of the selected item once the popup has closed', async () => {
    render(<LabelledSelect />);
    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.click(await screen.findByRole('option', { name: 'Banana' }));
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('combobox')).toHaveTextContent('Banana');
  });

  it('takes items as a map from value to label', () => {
    render(
      <Select.Root value="orange" items={{ apple: 'Apple', orange: 'Orange' }}>
        <Select.Trigger />
        <Select.Popup>
          <Select.Item value="apple">Apple</Select.Item>
          <Select.Item value="orange">Orange</Select.Item>
        </Select.Popup>
      </Select.Root>,
    );
    expect(screen.getByRole('combobox')).toHaveTextContent('Orange');
  });

  it('falls back to the raw value without items', () => {
    render(
      <Select.Root defaultValue="banana">
        <Select.Trigger />
        <Select.Popup>
          <Select.Item value="banana">Banana</Select.Item>
        </Select.Popup>
      </Select.Root>,
    );
    expect(screen.getByRole('combobox')).toHaveTextContent('banana');
  });

  it('applies custom className to Trigger', () => {
    render(
      <Select.Root>
        <Select.Trigger className="custom-trigger" />
        <Select.Popup>
          <Select.Item value="a">A</Select.Item>
        </Select.Popup>
      </Select.Root>,
    );
    expect(screen.getByRole('combobox')).toHaveClass('Select-Trigger', 'custom-trigger');
  });

  it('applies custom className to Popup', async () => {
    render(
      <Select.Root>
        <Select.Trigger />
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <Select.Popup className="custom-popup" {...({ 'data-testid': 'popup' } as any)}>
          <Select.Item value="a">A</Select.Item>
        </Select.Popup>
      </Select.Root>,
    );
    await userEvent.click(screen.getByRole('combobox'));
    const popup = await screen.findByTestId('popup');
    expect(popup).toHaveClass('Select-Popup', 'custom-popup');
  });

  it('applies custom className to Item', async () => {
    render(
      <Select.Root>
        <Select.Trigger />
        <Select.Popup>
          <Select.Item value="a" className="custom-item">
            A
          </Select.Item>
        </Select.Popup>
      </Select.Root>,
    );
    await userEvent.click(screen.getByRole('combobox'));
    const item = await screen.findByRole('option', { name: 'A' });
    expect(item).toHaveClass('Select-Item', 'custom-item');
  });

  it('marks disabled item with data-disabled', async () => {
    render(
      <Select.Root>
        <Select.Trigger />
        <Select.Popup>
          <Select.Item value="a" disabled>
            A
          </Select.Item>
        </Select.Popup>
      </Select.Root>,
    );
    await userEvent.click(screen.getByRole('combobox'));
    const item = await screen.findByRole('option', { name: 'A' });
    expect(item).toHaveAttribute('data-disabled');
  });

  it('marks trigger with data-disabled when root is disabled', () => {
    render(
      <Select.Root disabled>
        <Select.Trigger />
        <Select.Popup>
          <Select.Item value="a">A</Select.Item>
        </Select.Popup>
      </Select.Root>,
    );
    expect(screen.getByRole('combobox')).toHaveAttribute('data-disabled');
  });

  it('forwards ref to Trigger', () => {
    const ref = { current: null as HTMLButtonElement | null };
    render(
      <Select.Root>
        <Select.Trigger ref={ref} />
        <Select.Popup>
          <Select.Item value="a">A</Select.Item>
        </Select.Popup>
      </Select.Root>,
    );
    expect(ref.current).not.toBeNull();
    expect(ref.current?.tagName).toBe('BUTTON');
  });

  it('renders separator', async () => {
    render(
      <Select.Root>
        <Select.Trigger />
        <Select.Popup>
          <Select.Item value="a">A</Select.Item>
          <Select.Separator data-testid="sep" />
          <Select.Item value="b">B</Select.Item>
        </Select.Popup>
      </Select.Root>,
    );
    await userEvent.click(screen.getByRole('combobox'));
    await screen.findByRole('option', { name: 'A' });
    expect(screen.getByTestId('sep')).toHaveClass('Select-Separator');
  });

  it('renders group and group label', async () => {
    render(
      <Select.Root>
        <Select.Trigger />
        <Select.Popup>
          <Select.Group>
            <Select.GroupLabel>Category</Select.GroupLabel>
            <Select.Item value="a">A</Select.Item>
          </Select.Group>
        </Select.Popup>
      </Select.Root>,
    );
    await userEvent.click(screen.getByRole('combobox'));
    await screen.findByRole('option', { name: 'A' });
    expect(screen.getByText('Category')).toBeInTheDocument();
  });
});
