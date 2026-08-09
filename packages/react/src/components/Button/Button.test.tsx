import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';

describe('Button', () => {
  it('renders text', () => {
    render(
      <Button.Root>
        <Button.Text>Click me</Button.Text>
      </Button.Root>,
    );
    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
  });

  it('renders an icon alongside text', () => {
    render(
      <Button.Root>
        <Button.Icon>
          <svg data-testid="icon" />
        </Button.Icon>
        <Button.Text>Add Item</Button.Text>
      </Button.Root>,
    );

    const button = screen.getByRole('button', { name: 'Add Item' });
    expect(button).toContainElement(screen.getByTestId('icon'));
  });

  it('names an icon-only button from aria-label', () => {
    render(
      <Button.Root aria-label="Add item">
        <Button.Icon>
          <svg />
        </Button.Icon>
      </Button.Root>,
    );
    expect(screen.getByRole('button', { name: 'Add item' })).toBeInTheDocument();
  });

  it('keeps the icon out of the accessible name', () => {
    render(
      <Button.Root>
        <Button.Icon>decorative</Button.Icon>
        <Button.Text>Add Item</Button.Text>
      </Button.Root>,
    );
    expect(screen.getByRole('button', { name: 'Add Item' })).toBeInTheDocument();
  });

  it('applies variant class', () => {
    const { rerender } = render(
      <Button.Root variant="primary">
        <Button.Text>Primary</Button.Text>
      </Button.Root>,
    );
    expect(screen.getByRole('button')).toHaveClass('Button_variant_primary');

    rerender(
      <Button.Root variant="secondary">
        <Button.Text>Secondary</Button.Text>
      </Button.Root>,
    );
    expect(screen.getByRole('button')).toHaveClass('Button_variant_secondary');
  });

  it('calls onClick handler', async () => {
    const handleClick = vi.fn();
    render(
      <Button.Root onClick={handleClick}>
        <Button.Text>Click me</Button.Text>
      </Button.Root>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled when disabled prop is set', async () => {
    const handleClick = vi.fn();
    render(
      <Button.Root disabled onClick={handleClick}>
        <Button.Text>Disabled</Button.Text>
      </Button.Root>,
    );
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });
});
