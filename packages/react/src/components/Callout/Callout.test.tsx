import * as React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Callout } from './Callout';

describe('Callout', () => {
  it('renders its message', () => {
    render(
      <Callout.Root>
        <Callout.Text>Your changes have been saved.</Callout.Text>
      </Callout.Root>,
    );
    expect(screen.getByText('Your changes have been saved.')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    render(
      <Callout.Root className="custom" data-testid="callout">
        <Callout.Text>Note</Callout.Text>
      </Callout.Root>,
    );
    expect(screen.getByTestId('callout')).toHaveClass('Callout', 'custom');
  });

  it('defaults to the default color', () => {
    render(
      <Callout.Root data-testid="callout">
        <Callout.Text>Note</Callout.Text>
      </Callout.Root>,
    );
    expect(screen.getByTestId('callout')).toHaveClass('Callout_color_default');
  });

  it('applies color class', () => {
    const colors = ['default', 'success', 'warning', 'danger'] as const;
    const { rerender } = render(
      <Callout.Root data-testid="callout">
        <Callout.Text>Note</Callout.Text>
      </Callout.Root>,
    );

    for (const color of colors) {
      rerender(
        <Callout.Root color={color} data-testid="callout">
          <Callout.Text>Note</Callout.Text>
        </Callout.Root>,
      );
      expect(screen.getByTestId('callout')).toHaveClass(`Callout_color_${color}`);
    }
  });

  it('applies id', () => {
    render(
      <Callout.Root id="save-status" data-testid="callout">
        <Callout.Text>Note</Callout.Text>
      </Callout.Root>,
    );
    expect(screen.getByTestId('callout')).toHaveAttribute('id', 'save-status');
  });

  it('renders an icon part', () => {
    render(
      <Callout.Root>
        <Callout.Icon data-testid="icon">
          <svg />
        </Callout.Icon>
        <Callout.Text>Your trial ends in three days.</Callout.Text>
      </Callout.Root>,
    );
    const icon = screen.getByTestId('icon');
    expect(icon).toHaveClass('Callout-Icon');
  });

  it('renders the text part', () => {
    render(
      <Callout.Root>
        <Callout.Text className="custom" data-testid="text">
          Note
        </Callout.Text>
      </Callout.Root>,
    );
    expect(screen.getByTestId('text')).toHaveClass('Callout-Text', 'custom');
  });

  it('renders a close button with a default label and icon', () => {
    render(
      <Callout.Root>
        <Callout.Text>Note</Callout.Text>
        <Callout.Close />
      </Callout.Root>,
    );
    const close = screen.getByRole('button', { name: 'Dismiss' });
    expect(close).toHaveClass('Callout-Close');
    expect(close).toHaveAttribute('type', 'button');
    expect(close.innerHTML).toContain('<svg');
  });

  it('takes custom close content and label', () => {
    render(
      <Callout.Root>
        <Callout.Text>Note</Callout.Text>
        <Callout.Close aria-label="Hide message">Done</Callout.Close>
      </Callout.Root>,
    );
    expect(screen.getByRole('button', { name: 'Hide message' })).toHaveTextContent('Done');
  });

  it('removes the callout when closed', async () => {
    render(
      <Callout.Root data-testid="callout">
        <Callout.Text>Note</Callout.Text>
        <Callout.Close />
      </Callout.Root>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByTestId('callout')).not.toBeInTheDocument();
  });

  it('does not render when defaultOpen is false', () => {
    render(
      <Callout.Root defaultOpen={false} data-testid="callout">
        <Callout.Text>Note</Callout.Text>
      </Callout.Root>,
    );
    expect(screen.queryByTestId('callout')).not.toBeInTheDocument();
  });

  it('calls onOpenChange and stays open when controlled', async () => {
    const onOpenChange = vi.fn();
    render(
      <Callout.Root open onOpenChange={onOpenChange} data-testid="callout">
        <Callout.Text>Note</Callout.Text>
        <Callout.Close />
      </Callout.Root>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByTestId('callout')).toBeInTheDocument();
  });

  it('hides a controlled callout when open turns false', () => {
    const { rerender } = render(
      <Callout.Root open data-testid="callout">
        <Callout.Text>Note</Callout.Text>
      </Callout.Root>,
    );
    expect(screen.getByTestId('callout')).toBeInTheDocument();

    rerender(
      <Callout.Root open={false} data-testid="callout">
        <Callout.Text>Note</Callout.Text>
      </Callout.Root>,
    );
    expect(screen.queryByTestId('callout')).not.toBeInTheDocument();
  });

  it('runs onClick before closing, and keeps the callout open on preventDefault', async () => {
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    render(
      <Callout.Root data-testid="callout">
        <Callout.Text>Note</Callout.Text>
        <Callout.Close onClick={onClick} />
      </Callout.Root>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onClick).toHaveBeenCalled();
    expect(screen.getByTestId('callout')).toBeInTheDocument();
  });

  it('forwards refs', () => {
    const rootRef = React.createRef<HTMLDivElement>();
    const iconRef = React.createRef<HTMLSpanElement>();
    const textRef = React.createRef<HTMLDivElement>();
    const closeRef = React.createRef<HTMLButtonElement>();

    render(
      <Callout.Root ref={rootRef}>
        <Callout.Icon ref={iconRef}>
          <svg />
        </Callout.Icon>
        <Callout.Text ref={textRef}>Note</Callout.Text>
        <Callout.Close ref={closeRef} />
      </Callout.Root>,
    );

    expect(rootRef.current).toBeInstanceOf(HTMLDivElement);
    expect(iconRef.current).toBeInstanceOf(HTMLSpanElement);
    expect(textRef.current).toBeInstanceOf(HTMLDivElement);
    expect(closeRef.current).toBeInstanceOf(HTMLButtonElement);
  });
});
