import * as React from 'react';
import { render, screen } from '@testing-library/react';
import { Sparkline } from './Sparkline';

/**
 * A 100 × 20 box with no padding, so every expected coordinate below is a whole number that
 * can be read off the data rather than derived from an inset.
 */
function renderSparkline(props: Partial<React.ComponentProps<typeof Sparkline.Root>> = {}) {
  return render(
    <Sparkline.Root data={[0, 10, 5]} width={100} height={20} padding={0} {...props}>
      <Sparkline.Baseline data-testid="baseline" />
      <Sparkline.Area data-testid="area" />
      <Sparkline.Line data-testid="line" />
      <Sparkline.Spot data-testid="spot" />
    </Sparkline.Root>,
  );
}

function renderBars(
  props: Partial<React.ComponentProps<typeof Sparkline.Root>> = {},
  barsProps: Partial<React.ComponentProps<typeof Sparkline.Bars>> = {},
) {
  return render(
    <Sparkline.Root data={[1, 2, 3, 4]} width={100} height={20} padding={0} {...props}>
      <Sparkline.Bars data-testid="bars" {...barsProps} />
    </Sparkline.Root>,
  );
}

function bars(): SVGRectElement[] {
  return Array.from(screen.getByTestId('bars').querySelectorAll('rect'));
}

describe('Sparkline', () => {
  it('renders an image with the series as its accessible name', () => {
    renderSparkline();
    expect(screen.getByRole('img')).toHaveAccessibleName(
      'Sparkline: 3 points, from 0 to 5, trending up (low 0, high 10)',
    );
  });

  it('draws into a box of the given size', () => {
    renderSparkline({ width: 64, height: 16 });
    const root = screen.getByRole('img');
    expect(root).toHaveAttribute('viewBox', '0 0 64 16');
    expect(root).toHaveAttribute('width', '64');
    expect(root).toHaveAttribute('height', '16');
  });

  it('applies custom className alongside its own', () => {
    renderSparkline({ className: 'custom' });
    expect(screen.getByRole('img')).toHaveClass('Sparkline', 'custom');
  });

  it('applies the color class', () => {
    renderSparkline({ color: 'danger' });
    expect(screen.getByRole('img')).toHaveClass('Sparkline_color_danger');
  });

  it('defaults to the neutral color', () => {
    renderSparkline();
    expect(screen.getByRole('img')).toHaveClass('Sparkline_color_default');
  });

  it('throws when a part is rendered outside the root', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Sparkline.Line />)).toThrow(
      'Sparkline.Line must be rendered inside Sparkline.Root.',
    );
    error.mockRestore();
  });

  describe('accessible name', () => {
    it('names the direction the series moved in', () => {
      renderSparkline({ data: [10, 3, 4] });
      expect(screen.getByRole('img')).toHaveAccessibleName(
        'Sparkline: 3 points, from 10 to 4, trending down (low 3, high 10)',
      );
    });

    it('calls a series that ends where it started flat', () => {
      renderSparkline({ data: [5, 1, 5] });
      expect(screen.getByRole('img')).toHaveAccessibleName(
        'Sparkline: 3 points, from 5 to 5, flat (low 1, high 5)',
      );
    });

    it('reads a single reading as the value itself', () => {
      renderSparkline({ data: [7] });
      expect(screen.getByRole('img')).toHaveAccessibleName('Sparkline: one point, 7');
    });

    it('says so when there is nothing to plot', () => {
      renderSparkline({ data: [] });
      expect(screen.getByRole('img')).toHaveAccessibleName('Sparkline: no data');
    });

    it('counts only the points that are plottable', () => {
      renderSparkline({ data: [1, null, 3] });
      expect(screen.getByRole('img')).toHaveAccessibleName(
        'Sparkline: 2 points, from 1 to 3, trending up (low 1, high 3)',
      );
    });

    it('formats the numbers with the given Intl options', () => {
      renderSparkline({
        data: [1200, 3400],
        locale: 'en-US',
        format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 },
      });
      expect(screen.getByRole('img')).toHaveAccessibleName(
        'Sparkline: 2 points, from $1,200 to $3,400, trending up (low $1,200, high $3,400)',
      );
    });

    it('hands the summary to a custom wording', () => {
      renderSparkline({
        getAriaLabel: (summary) =>
          `${summary.count} weeks, ${summary.direction}, last ${summary.format(summary.last!)}`,
      });
      expect(screen.getByRole('img')).toHaveAccessibleName('3 weeks, up, last 5');
    });

    it('gives way to an aria-label passed directly', () => {
      render(
        <Sparkline.Root data={[1, 2]} aria-label="Revenue, last 7 days">
          <Sparkline.Line />
        </Sparkline.Root>,
      );
      expect(screen.getByRole('img')).toHaveAccessibleName('Revenue, last 7 days');
    });
  });

  describe('line', () => {
    it('runs through every point', () => {
      renderSparkline();
      expect(screen.getByTestId('line')).toHaveAttribute('d', 'M0 20 L50 0 L100 10');
    });

    it('breaks at a gap instead of bridging it', () => {
      renderSparkline({ data: [1, null, 3] });
      expect(screen.getByTestId('line')).toHaveAttribute('d', 'M0 20 L0 20 M100 0 L100 0');
    });

    it('centres a lone reading, which has no range to spread over', () => {
      renderSparkline({ data: [5] });
      expect(screen.getByTestId('line')).toHaveAttribute('d', 'M50 10 L50 10');
    });

    it('runs a flat series through the middle rather than along an edge', () => {
      renderSparkline({ data: [4, 4, 4] });
      expect(screen.getByTestId('line')).toHaveAttribute('d', 'M0 10 L50 10 L100 10');
    });

    it('measures against explicit bounds', () => {
      renderSparkline({ min: 0, max: 20 });
      expect(screen.getByTestId('line')).toHaveAttribute('d', 'M0 20 L50 10 L100 15');
    });

    it('renders nothing when there is nothing to plot', () => {
      renderSparkline({ data: [] });
      expect(screen.queryByTestId('line')).not.toBeInTheDocument();
    });
  });

  describe('area', () => {
    it('closes the run against the baseline', () => {
      renderSparkline();
      expect(screen.getByTestId('area')).toHaveAttribute(
        'd',
        'M0 20 L0 20 L50 0 L100 10 L100 20 Z',
      );
    });

    it('fills to a baseline the series does not touch', () => {
      renderSparkline({ data: [4, 8], baseline: 6 });
      expect(screen.getByTestId('area')).toHaveAttribute('d', 'M0 10 L0 20 L100 0 L100 10 Z');
    });

    it('encloses nothing under an isolated reading', () => {
      renderSparkline({ data: [1, null, 3] });
      expect(screen.queryByTestId('area')).not.toBeInTheDocument();
    });
  });

  describe('bars', () => {
    it('stands one bar per reading on the baseline', () => {
      renderBars();
      const [first, , , last] = bars();
      expect(bars()).toHaveLength(4);
      expect(first).toHaveAttribute('x', '1');
      expect(first).toHaveAttribute('width', '23');
      expect(last).toHaveAttribute('x', '76');
      expect(last).toHaveAttribute('y', '0');
      expect(last).toHaveAttribute('height', '20');
    });

    it('keeps a hairline stub for a reading that sits on the baseline', () => {
      renderBars();
      const [first] = bars();
      expect(first).toHaveAttribute('height', '1');
      expect(first).toHaveAttribute('y', '19');
    });

    it('hangs a bar below the baseline when the value is negative', () => {
      renderBars({ data: [-2, 0, 3] });
      const [below, zero, above] = bars();
      expect(below).toHaveAttribute('y', '12');
      expect(below).toHaveAttribute('height', '8');
      expect(zero).toHaveAttribute('y', '11');
      expect(zero).toHaveAttribute('height', '1');
      expect(above).toHaveAttribute('y', '0');
      expect(above).toHaveAttribute('height', '12');
    });

    it('takes the gap out of the band', () => {
      renderBars({}, { gap: 0 });
      const [first, second] = bars();
      expect(first).toHaveAttribute('width', '25');
      expect(first).toHaveAttribute('x', '0');
      expect(second).toHaveAttribute('x', '25');
    });

    it('keeps a hairline bar when the band has no room for the gap', () => {
      renderBars({ data: Array.from({ length: 100 }, (_, index) => index + 1) });
      expect(bars()[99]).toHaveAttribute('width', '1');
    });

    it('caps the radius at half the bar, in either direction', () => {
      renderBars({}, { radius: 20 });
      // 23 wide and 20 tall, so the height is what runs out first.
      expect(bars()[3]).toHaveAttribute('rx', '10');
      // The stub is 1 tall, and a radius above 0.5 would bulge it into a lens.
      expect(bars()[0]).toHaveAttribute('rx', '0.5');
    });

    it('leaves a gap unfilled', () => {
      renderBars({ data: [1, null, 3] });
      expect(bars()).toHaveLength(2);
    });
  });

  describe('spot', () => {
    it('marks the last reading by default', () => {
      renderSparkline();
      const spot = screen.getByTestId('spot');
      expect(spot).toHaveAttribute('cx', '100');
      expect(spot).toHaveAttribute('cy', '10');
    });

    it('marks the last reading there was, not the last entry', () => {
      renderSparkline({ data: [1, 2, null] });
      expect(screen.getByTestId('spot')).toHaveAttribute('cx', '50');
    });

    it('marks the highest reading', () => {
      render(
        <Sparkline.Root data={[0, 10, 5]} width={100} height={20} padding={0}>
          <Sparkline.Spot data-testid="spot" point="max" />
        </Sparkline.Root>,
      );
      const spot = screen.getByTestId('spot');
      expect(spot).toHaveAttribute('cx', '50');
      expect(spot).toHaveAttribute('cy', '0');
    });

    it('marks the lowest reading', () => {
      render(
        <Sparkline.Root data={[0, 10, 5]} width={100} height={20} padding={0}>
          <Sparkline.Spot data-testid="spot" point="min" />
        </Sparkline.Root>,
      );
      const spot = screen.getByTestId('spot');
      expect(spot).toHaveAttribute('cx', '0');
      expect(spot).toHaveAttribute('cy', '20');
    });

    it('marks a given index', () => {
      render(
        <Sparkline.Root data={[0, 10, 5]} width={100} height={20} padding={0}>
          <Sparkline.Spot data-testid="spot" point={1} r={3} />
        </Sparkline.Root>,
      );
      const spot = screen.getByTestId('spot');
      expect(spot).toHaveAttribute('cx', '50');
      expect(spot).toHaveAttribute('r', '3');
    });

    it('marks nothing when that index is a gap', () => {
      render(
        <Sparkline.Root data={[1, null, 3]} width={100} height={20} padding={0}>
          <Sparkline.Spot data-testid="spot" point={1} />
        </Sparkline.Root>,
      );
      expect(screen.queryByTestId('spot')).not.toBeInTheDocument();
    });

    it('marks nothing when there is nothing to plot', () => {
      renderSparkline({ data: [] });
      expect(screen.queryByTestId('spot')).not.toBeInTheDocument();
    });
  });

  describe('baseline', () => {
    it('runs across the box at the value marks are anchored to', () => {
      renderSparkline();
      const baseline = screen.getByTestId('baseline');
      expect(baseline).toHaveAttribute('y1', '20');
      expect(baseline).toHaveAttribute('y2', '20');
      expect(baseline).toHaveAttribute('x1', '0');
      expect(baseline).toHaveAttribute('x2', '100');
    });

    it('follows an explicit baseline', () => {
      renderSparkline({ baseline: 5 });
      expect(screen.getByTestId('baseline')).toHaveAttribute('y1', '10');
    });

    it('can be drawn at a value of its own, for a target or an average', () => {
      render(
        <Sparkline.Root data={[0, 10, 5]} width={100} height={20} padding={0}>
          <Sparkline.Baseline data-testid="baseline" value={5} />
        </Sparkline.Root>,
      );
      expect(screen.getByTestId('baseline')).toHaveAttribute('y1', '10');
    });

    it('stays inside the box when the value is out of range', () => {
      render(
        <Sparkline.Root data={[0, 10, 5]} width={100} height={20} padding={0}>
          <Sparkline.Baseline data-testid="baseline" value={999} />
        </Sparkline.Root>,
      );
      expect(screen.getByTestId('baseline')).toHaveAttribute('y1', '0');
    });
  });

  it('insets the drawing area by the padding', () => {
    renderSparkline({ padding: 2 });
    // 100 × 20 inset by 2 leaves 96 × 16, so the run starts at x = 2 and the peak at y = 2.
    expect(screen.getByTestId('line')).toHaveAttribute('d', 'M2 18 L50 2 L98 10');
  });
});
