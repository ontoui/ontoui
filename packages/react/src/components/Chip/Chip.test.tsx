import * as React from 'react';
import { render, screen } from '@testing-library/react';
import { Chip } from './Chip';

describe('Chip', () => {
  it('renders its label', () => {
    render(
      <Chip.Root>
        <Chip.Text>In review</Chip.Text>
      </Chip.Root>,
    );
    expect(screen.getByText('In review')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    render(
      <Chip.Root className="custom" data-testid="chip">
        <Chip.Text>Draft</Chip.Text>
      </Chip.Root>,
    );
    expect(screen.getByTestId('chip')).toHaveClass('Chip', 'custom');
  });

  it('defaults to the default color', () => {
    render(
      <Chip.Root data-testid="chip">
        <Chip.Text>Draft</Chip.Text>
      </Chip.Root>,
    );
    expect(screen.getByTestId('chip')).toHaveClass('Chip_color_default');
  });

  it('applies color class', () => {
    const colors = ['default', 'success', 'warning', 'danger'] as const;
    const { rerender } = render(
      <Chip.Root data-testid="chip">
        <Chip.Text>Draft</Chip.Text>
      </Chip.Root>,
    );

    for (const color of colors) {
      rerender(
        <Chip.Root color={color} data-testid="chip">
          <Chip.Text>Draft</Chip.Text>
        </Chip.Root>,
      );
      expect(screen.getByTestId('chip')).toHaveClass(`Chip_color_${color}`);
    }
  });

  it('applies id', () => {
    render(
      <Chip.Root id="status" data-testid="chip">
        <Chip.Text>Draft</Chip.Text>
      </Chip.Root>,
    );
    expect(screen.getByTestId('chip')).toHaveAttribute('id', 'status');
  });

  it('renders an icon part', () => {
    render(
      <Chip.Root>
        <Chip.Icon data-testid="icon">
          <svg />
        </Chip.Icon>
        <Chip.Text>Published</Chip.Text>
      </Chip.Root>,
    );
    const icon = screen.getByTestId('icon');
    expect(icon).toHaveClass('Chip-Icon');
  });

  it('forwards refs', () => {
    const rootRef = React.createRef<HTMLSpanElement>();
    const iconRef = React.createRef<HTMLSpanElement>();
    const textRef = React.createRef<HTMLSpanElement>();

    render(
      <Chip.Root ref={rootRef}>
        <Chip.Icon ref={iconRef}>
          <svg />
        </Chip.Icon>
        <Chip.Text ref={textRef}>Draft</Chip.Text>
      </Chip.Root>,
    );

    expect(rootRef.current).toBeInstanceOf(HTMLSpanElement);
    expect(iconRef.current).toBeInstanceOf(HTMLSpanElement);
    expect(textRef.current).toBeInstanceOf(HTMLSpanElement);
  });
});
