import * as React from 'react';
import { render, screen } from '@testing-library/react';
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

  it('applies role', () => {
    render(
      <Callout.Root role="status">
        <Callout.Text>Saved</Callout.Text>
      </Callout.Root>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
  });

  it('renders an icon hidden from screen readers', () => {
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
    expect(icon).toHaveAttribute('aria-hidden', 'true');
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

  it('forwards refs', () => {
    const rootRef = React.createRef<HTMLDivElement>();
    const iconRef = React.createRef<HTMLSpanElement>();
    const textRef = React.createRef<HTMLDivElement>();

    render(
      <Callout.Root ref={rootRef}>
        <Callout.Icon ref={iconRef}>
          <svg />
        </Callout.Icon>
        <Callout.Text ref={textRef}>Note</Callout.Text>
      </Callout.Root>,
    );

    expect(rootRef.current).toBeInstanceOf(HTMLDivElement);
    expect(iconRef.current).toBeInstanceOf(HTMLSpanElement);
    expect(textRef.current).toBeInstanceOf(HTMLDivElement);
  });
});
