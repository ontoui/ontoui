import * as React from 'react';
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

  it('renders an icon-only button', () => {
    render(
      <Button.Root>
        <Button.Icon>
          <svg data-testid="icon" />
        </Button.Icon>
      </Button.Root>,
    );
    expect(screen.getByRole('button')).toContainElement(screen.getByTestId('icon'));
  });

  it('wraps a bare label in Button.Text', () => {
    render(<Button.Root>Click me</Button.Root>);
    // A button holding no `Button.Text` is laid out as icon-only — a square the height of the
    // button — which would squeeze the label.
    expect(screen.getByText('Click me')).toHaveClass('Button-Text');
  });

  it('leaves an icon-only button unlabelled', () => {
    render(
      <Button.Root>
        <Button.Icon>
          <svg data-testid="icon" />
        </Button.Icon>
      </Button.Root>,
    );
    const button = screen.getByRole('button');
    // eslint-disable-next-line testing-library/no-node-access
    expect(button.querySelector('.Button-Text')).toBeNull();
  });

  it('leaves a button with nothing to show unlabelled', () => {
    render(<Button.Root>{false}</Button.Root>);
    const button = screen.getByRole('button');
    // eslint-disable-next-line testing-library/no-node-access
    expect(button.querySelector('.Button-Text')).toBeNull();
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

  it('defaults to type="button"', () => {
    render(
      <Button.Root>
        <Button.Text>Click me</Button.Text>
      </Button.Root>,
    );
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  it('applies the type prop', () => {
    const { rerender } = render(
      <Button.Root type="submit">
        <Button.Text>Save</Button.Text>
      </Button.Root>,
    );
    expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');

    rerender(
      <Button.Root type="reset">
        <Button.Text>Reset</Button.Text>
      </Button.Root>,
    );
    expect(screen.getByRole('button')).toHaveAttribute('type', 'reset');
  });

  it('submits the enclosing form with type="submit"', async () => {
    const handleSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={handleSubmit}>
        <Button.Root type="submit">
          <Button.Text>Save</Button.Text>
        </Button.Root>
      </form>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(handleSubmit).toHaveBeenCalledTimes(1);
  });

  it('leaves the enclosing form alone by default', async () => {
    const handleSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={handleSubmit}>
        <Button.Root>
          <Button.Text>Save</Button.Text>
        </Button.Root>
      </form>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(handleSubmit).not.toHaveBeenCalled();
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
