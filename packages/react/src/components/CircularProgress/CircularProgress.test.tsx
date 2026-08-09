import * as React from 'react';
import { render, screen } from '@testing-library/react';
import { CircularProgress } from './CircularProgress';

/** The ring with every part attached, which is how it is meant to be used. */
function renderRing(props: Partial<React.ComponentProps<typeof CircularProgress.Root>> = {}) {
  return render(
    <CircularProgress.Root value={50} {...props}>
      <CircularProgress.Track data-testid="track">
        <CircularProgress.Indicator data-testid="indicator" />
      </CircularProgress.Track>
      <CircularProgress.Value data-testid="value" />
      <CircularProgress.Label>Uploading</CircularProgress.Label>
    </CircularProgress.Root>,
  );
}

/**
 * The rail is decorative — no role, no text, no test id of its own — so the `<svg>` it is
 * drawn into is the only handle on it.
 */
function railOf(): SVGCircleElement {
  // eslint-disable-next-line testing-library/no-node-access
  const rail = screen.getByTestId('track').querySelector('.CircularProgress-Rail');
  if (!rail) {
    throw new Error('No rail rendered.');
  }
  return rail as SVGCircleElement;
}

describe('CircularProgress', () => {
  it('renders a progressbar carrying the value and its bounds', () => {
    renderRing();
    const ring = screen.getByRole('progressbar');
    expect(ring).toHaveAttribute('aria-valuenow', '50');
    expect(ring).toHaveAttribute('aria-valuemin', '0');
    expect(ring).toHaveAttribute('aria-valuemax', '100');
  });

  it('names the ring with its label', () => {
    renderRing();
    expect(screen.getByRole('progressbar')).toHaveAccessibleName('Uploading');
  });

  it('applies custom className alongside its own', () => {
    renderRing({ className: 'custom' });
    expect(screen.getByRole('progressbar')).toHaveClass('CircularProgress', 'custom');
  });

  it('applies the color class', () => {
    renderRing({ color: 'success' });
    expect(screen.getByRole('progressbar')).toHaveClass('CircularProgress_color_success');
  });

  describe('geometry', () => {
    it('publishes the size, thickness and circumference to the stylesheet', () => {
      renderRing({ size: 40, thickness: 4 });
      const style = screen.getByRole('progressbar').getAttribute('style');
      expect(style).toContain('--circular-progress-size: 40px');
      expect(style).toContain('--circular-progress-thickness: 4px');
      // 2π × 18, the radius the stroke is centred on.
      expect(style).toContain('--circular-progress-circumference: 113.097');
    });

    it('sizes the viewBox to the diameter', () => {
      renderRing({ size: 64 });
      expect(screen.getByTestId('track')).toHaveAttribute('viewBox', '0 0 64 64');
    });

    it('insets the circles by half the stroke so the ring is not clipped', () => {
      renderRing({ size: 40, thickness: 8 });
      expect(railOf()).toHaveAttribute('r', '16');
      expect(screen.getByTestId('indicator')).toHaveAttribute('r', '16');
      expect(screen.getByTestId('indicator')).toHaveAttribute('cx', '20');
      expect(screen.getByTestId('indicator')).toHaveAttribute('cy', '20');
    });

    it('keeps the radius non-negative when the stroke outgrows the ring', () => {
      renderRing({ size: 10, thickness: 40 });
      expect(screen.getByTestId('indicator')).toHaveAttribute('r', '0');
    });
  });

  describe('indicator', () => {
    it('draws the completed share of the circumference', () => {
      renderRing({ value: 50, size: 40, thickness: 4 });
      const indicator = screen.getByTestId('indicator');
      expect(indicator).toHaveStyle({ strokeDasharray: '113.097' });
      // Half the circumference is still hidden at 50%.
      expect(indicator).toHaveStyle({ strokeDashoffset: '56.5487' });
    });

    it('leaves nothing hidden when the task is complete', () => {
      renderRing({ value: 100 });
      expect(screen.getByTestId('indicator')).toHaveStyle({ strokeDashoffset: '0' });
    });

    it('measures the share against custom bounds', () => {
      renderRing({ value: 3, min: 1, max: 5, size: 40, thickness: 4 });
      expect(screen.getByTestId('indicator')).toHaveStyle({ strokeDashoffset: '56.5487' });
    });

    it('clamps a value outside its bounds', () => {
      renderRing({ value: 250 });
      expect(screen.getByTestId('indicator')).toHaveStyle({ strokeDashoffset: '0' });
    });

    it('draws nothing when the bounds are empty', () => {
      renderRing({ value: 5, min: 5, max: 5, size: 40, thickness: 4 });
      expect(screen.getByTestId('indicator')).toHaveStyle({ strokeDashoffset: '113.097' });
    });
  });

  describe('status', () => {
    it('marks a partial value as progressing', () => {
      renderRing({ value: 50 });
      expect(screen.getByRole('progressbar')).toHaveAttribute('data-progressing');
      expect(screen.getByTestId('track')).toHaveAttribute('data-progressing');
      expect(screen.getByTestId('indicator')).toHaveAttribute('data-progressing');
    });

    it('marks a full value as complete', () => {
      renderRing({ value: 100 });
      expect(screen.getByRole('progressbar')).toHaveAttribute('data-complete');
      expect(screen.getByTestId('indicator')).toHaveAttribute('data-complete');
    });

    it('marks a null value as indeterminate', () => {
      renderRing({ value: null });
      expect(screen.getByRole('progressbar')).toHaveAttribute('data-indeterminate');
      expect(screen.getByTestId('track')).toHaveAttribute('data-indeterminate');
      expect(screen.getByTestId('indicator')).toHaveAttribute('data-indeterminate');
    });
  });

  describe('indeterminate', () => {
    it('leaves aria-valuenow off, which is what says the value is unknown', () => {
      renderRing({ value: null });
      expect(screen.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow');
    });

    it('leaves the arc undrawn, so the stylesheet animates it', () => {
      renderRing({ value: null });
      const indicator = screen.getByTestId('indicator');
      expect(indicator.getAttribute('style')).toBeNull();
    });

    it('renders no value text', () => {
      renderRing({ value: null });
      expect(screen.getByTestId('value')).toBeEmptyDOMElement();
    });
  });

  it('reads the value as a percentage', () => {
    renderRing({ value: 50 });
    expect(screen.getByTestId('value')).toHaveTextContent('50%');
  });

  it('hands the formatted and raw value to a render prop', () => {
    render(
      <CircularProgress.Root value={3} min={0} max={5} format={{ style: 'decimal' }}>
        <CircularProgress.Value data-testid="value">
          {(formatted, value) => `${formatted} of 5 (${value})`}
        </CircularProgress.Value>
      </CircularProgress.Root>,
    );
    expect(screen.getByTestId('value')).toHaveTextContent('3 of 5 (3)');
  });

  it('hides the ring from screen readers, which already hear the root', () => {
    renderRing();
    expect(screen.getByTestId('track')).toHaveAttribute('aria-hidden', 'true');
  });

  it('tells you which part was rendered outside the root', () => {
    // The parts read their geometry from the root, so this would otherwise fail deeper in.
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<CircularProgress.Track />)).toThrow(
      'CircularProgress.Track must be rendered inside CircularProgress.Root.',
    );
    error.mockRestore();
  });
});
