import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NumberField } from './NumberField';

function renderField(props: React.ComponentProps<typeof NumberField.Root> = {}) {
  return render(
    <NumberField.Root {...props}>
      <NumberField.Label>Quantity</NumberField.Label>
      <NumberField.Group>
        <NumberField.Decrement />
        <NumberField.Input />
        <NumberField.Increment />
      </NumberField.Group>
    </NumberField.Root>,
  );
}

describe('NumberField', () => {
  describe('NumberField.Root', () => {
    it('renders children', () => {
      renderField();
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('forwards ref', () => {
      const ref = vi.fn();
      render(<NumberField.Root ref={ref} />);
      expect(ref).toHaveBeenCalled();
    });

    it('applies custom className', () => {
      render(<NumberField.Root className="custom-root" data-testid="root" />);
      expect(screen.getByTestId('root')).toHaveClass('custom-root');
    });

    it('applies style to the outer element', () => {
      render(<NumberField.Root style={{ width: '280px' }} data-testid="root" />);
      expect(screen.getByTestId('root')).toHaveStyle({ width: '280px' });
    });

    it('renders the defaultValue in the input', () => {
      renderField({ defaultValue: 42 });
      expect(screen.getByRole('textbox')).toHaveValue('42');
    });

    it('renders a controlled value', () => {
      renderField({ value: 7 });
      expect(screen.getByRole('textbox')).toHaveValue('7');
    });

    it('formats the value with the format prop', () => {
      renderField({
        defaultValue: 1000,
        locale: 'en-US',
        format: { style: 'currency', currency: 'USD' },
      });
      expect(screen.getByRole('textbox')).toHaveValue('$1,000.00');
    });

    it('submits the value under the given name', () => {
      render(
        <form data-testid="form">
          <NumberField.Root name="quantity" defaultValue={3}>
            <NumberField.Group>
              <NumberField.Input />
            </NumberField.Group>
          </NumberField.Root>
        </form>,
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      expect(new FormData(form).get('quantity')).toBe('3');
    });
  });

  describe('NumberField.Label', () => {
    it('renders label text', () => {
      renderField();
      expect(screen.getByText('Quantity')).toBeInTheDocument();
    });

    it('is associated with the input', () => {
      renderField();
      expect(screen.getByLabelText('Quantity')).toBe(screen.getByRole('textbox'));
    });
  });

  describe('NumberField.Input', () => {
    it('calls onValueChange when a number is typed', async () => {
      const handleValueChange = vi.fn();
      renderField({ onValueChange: handleValueChange });
      await userEvent.type(screen.getByRole('textbox'), '5');
      expect(handleValueChange).toHaveBeenCalledWith(5, expect.anything());
    });

    it('increments with the up arrow key', async () => {
      renderField({ defaultValue: 1 });
      const input = screen.getByRole('textbox');
      await userEvent.click(input);
      await userEvent.keyboard('{ArrowUp}');
      expect(input).toHaveValue('2');
    });

    it('decrements with the down arrow key', async () => {
      renderField({ defaultValue: 1 });
      const input = screen.getByRole('textbox');
      await userEvent.click(input);
      await userEvent.keyboard('{ArrowDown}');
      expect(input).toHaveValue('0');
    });

    it('is disabled when the root is disabled', () => {
      renderField({ disabled: true });
      expect(screen.getByRole('textbox')).toBeDisabled();
    });

    it('is read-only when the root is read-only', () => {
      renderField({ readOnly: true });
      expect(screen.getByRole('textbox')).toHaveAttribute('readonly');
    });

    it('renders with a placeholder', () => {
      render(
        <NumberField.Root>
          <NumberField.Group>
            <NumberField.Input placeholder="0" />
          </NumberField.Group>
        </NumberField.Root>,
      );
      expect(screen.getByPlaceholderText('0')).toBeInTheDocument();
    });

    it('forwards ref', () => {
      const ref = vi.fn();
      render(
        <NumberField.Root>
          <NumberField.Group>
            <NumberField.Input ref={ref} />
          </NumberField.Group>
        </NumberField.Root>,
      );
      expect(ref).toHaveBeenCalled();
    });
  });

  describe('NumberField.Increment / NumberField.Decrement', () => {
    it('have accessible names by default', () => {
      renderField();
      expect(screen.getByRole('button', { name: 'Increase' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Decrease' })).toBeInTheDocument();
    });

    it('increments the value when pressed', async () => {
      renderField({ defaultValue: 1 });
      await userEvent.click(screen.getByRole('button', { name: 'Increase' }));
      expect(screen.getByRole('textbox')).toHaveValue('2');
    });

    it('decrements the value when pressed', async () => {
      renderField({ defaultValue: 1 });
      await userEvent.click(screen.getByRole('button', { name: 'Decrease' }));
      expect(screen.getByRole('textbox')).toHaveValue('0');
    });

    it('steps by the step prop', async () => {
      renderField({ defaultValue: 0, step: 5 });
      await userEvent.click(screen.getByRole('button', { name: 'Increase' }));
      expect(screen.getByRole('textbox')).toHaveValue('5');
    });

    it('does not step past max', async () => {
      renderField({ defaultValue: 10, max: 10 });
      await userEvent.click(screen.getByRole('button', { name: 'Increase' }));
      expect(screen.getByRole('textbox')).toHaveValue('10');
    });

    it('does not step past min', async () => {
      renderField({ defaultValue: 0, min: 0 });
      await userEvent.click(screen.getByRole('button', { name: 'Decrease' }));
      expect(screen.getByRole('textbox')).toHaveValue('0');
    });

    it('are disabled when the root is disabled', () => {
      renderField({ disabled: true });
      expect(screen.getByRole('button', { name: 'Increase' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Decrease' })).toBeDisabled();
    });

    it('renders custom icons', () => {
      render(
        <NumberField.Root>
          <NumberField.Group>
            <NumberField.Decrement>less</NumberField.Decrement>
            <NumberField.Input />
            <NumberField.Increment>more</NumberField.Increment>
          </NumberField.Group>
        </NumberField.Root>,
      );
      expect(screen.getByRole('button', { name: 'Increase' })).toHaveTextContent('more');
      expect(screen.getByRole('button', { name: 'Decrease' })).toHaveTextContent('less');
    });

    it('accepts an aria-label override', () => {
      render(
        <NumberField.Root>
          <NumberField.Group>
            <NumberField.Increment aria-label="Augmenter" />
          </NumberField.Group>
        </NumberField.Root>,
      );
      expect(screen.getByRole('button', { name: 'Augmenter' })).toBeInTheDocument();
    });
  });

  describe('NumberField.Group', () => {
    it('is marked focused while the input has focus', async () => {
      render(
        <NumberField.Root>
          <NumberField.Group data-testid="group">
            <NumberField.Input />
          </NumberField.Group>
        </NumberField.Root>,
      );
      await userEvent.click(screen.getByRole('textbox'));
      expect(screen.getByTestId('group')).toHaveAttribute('data-focused');
    });

    it('is marked invalid when the root is invalid', () => {
      render(
        <NumberField.Root invalid>
          <NumberField.Group data-testid="group">
            <NumberField.Input />
          </NumberField.Group>
        </NumberField.Root>,
      );
      expect(screen.getByTestId('group')).toHaveAttribute('data-invalid');
    });

    it('is marked disabled when the root is disabled', () => {
      render(
        <NumberField.Root disabled>
          <NumberField.Group data-testid="group">
            <NumberField.Input />
          </NumberField.Group>
        </NumberField.Root>,
      );
      expect(screen.getByTestId('group')).toHaveAttribute('data-disabled');
    });
  });

  describe('NumberField.ScrubArea', () => {
    it('renders children', () => {
      render(
        <NumberField.Root>
          <NumberField.ScrubArea>
            <NumberField.Label>Price</NumberField.Label>
          </NumberField.ScrubArea>
        </NumberField.Root>,
      );
      expect(screen.getByText('Price')).toBeInTheDocument();
    });

    it('applies the direction modifier class', () => {
      render(
        <NumberField.Root>
          <NumberField.ScrubArea direction="vertical" data-testid="scrub" />
        </NumberField.Root>,
      );
      expect(screen.getByTestId('scrub')).toHaveClass('NumberField-ScrubArea_direction_vertical');
    });
  });

  describe('NumberField.Description', () => {
    it('renders description text', () => {
      render(
        <NumberField.Root>
          <NumberField.Description>Between 1 and 10.</NumberField.Description>
        </NumberField.Root>,
      );
      expect(screen.getByText('Between 1 and 10.')).toBeInTheDocument();
    });

    it('describes the input', () => {
      render(
        <NumberField.Root>
          <NumberField.Group>
            <NumberField.Input />
          </NumberField.Group>
          <NumberField.Description>Between 1 and 10.</NumberField.Description>
        </NumberField.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Between 1 and 10.');
    });
  });

  describe('NumberField.Error', () => {
    it('marks the root as invalid when the invalid prop is set', () => {
      render(
        <NumberField.Root invalid data-testid="root">
          <NumberField.Error>Enter a quantity.</NumberField.Error>
        </NumberField.Root>,
      );
      expect(screen.getByTestId('root')).toHaveAttribute('data-invalid');
    });

    it('renders the error message when invalid', () => {
      render(
        <NumberField.Root invalid>
          <NumberField.Error>Enter a quantity.</NumberField.Error>
        </NumberField.Root>,
      );
      expect(screen.getByText('Enter a quantity.')).toBeInTheDocument();
    });

    it('stays hidden while the field is valid', () => {
      render(
        <NumberField.Root>
          <NumberField.Error>Enter a quantity.</NumberField.Error>
        </NumberField.Root>,
      );
      expect(screen.queryByText('Enter a quantity.')).not.toBeInTheDocument();
    });

    it('honours an explicit match prop over the root invalid state', () => {
      render(
        <NumberField.Root invalid>
          <NumberField.Error match="rangeOverflow">Too large.</NumberField.Error>
        </NumberField.Root>,
      );
      expect(screen.queryByText('Too large.')).not.toBeInTheDocument();
    });

    it('describes the input when shown', () => {
      render(
        <NumberField.Root invalid>
          <NumberField.Group>
            <NumberField.Input />
          </NumberField.Group>
          <NumberField.Error>Enter a quantity.</NumberField.Error>
        </NumberField.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Enter a quantity.');
    });
  });
});
