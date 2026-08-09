import * as React from 'react';
import { render, screen } from '@testing-library/react';
import { Progress } from './Progress';

/** The bar with every part attached, which is how it is meant to be used. */
function renderProgress(props: Partial<React.ComponentProps<typeof Progress.Root>> = {}) {
  return render(
    <Progress.Root value={40} {...props}>
      <Progress.Label>Uploading</Progress.Label>
      <Progress.Value data-testid="value" />
      <Progress.Track data-testid="track">
        <Progress.Indicator data-testid="indicator" />
      </Progress.Track>
    </Progress.Root>,
  );
}

describe('Progress', () => {
  it('renders a progressbar carrying the value and its bounds', () => {
    renderProgress();
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '40');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
  });

  it('names the bar with its label', () => {
    renderProgress();
    expect(screen.getByRole('progressbar')).toHaveAccessibleName('Uploading');
  });

  it('honours custom bounds', () => {
    renderProgress({ value: 3, min: 1, max: 5 });
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '3');
    expect(bar).toHaveAttribute('aria-valuemin', '1');
    expect(bar).toHaveAttribute('aria-valuemax', '5');
  });

  it('applies custom className alongside its own', () => {
    renderProgress({ className: 'custom' });
    expect(screen.getByRole('progressbar')).toHaveClass('Progress', 'custom');
  });

  it('applies the color class', () => {
    renderProgress({ color: 'danger' });
    expect(screen.getByRole('progressbar')).toHaveClass('Progress_color_danger');
  });

  it('defaults to the neutral color', () => {
    renderProgress();
    expect(screen.getByRole('progressbar')).toHaveClass('Progress_color_default');
  });

  describe('value', () => {
    it('reads the value as a percentage', () => {
      renderProgress({ value: 40 });
      expect(screen.getByTestId('value')).toHaveTextContent('40%');
    });

    it('formats with the given Intl options', () => {
      renderProgress({ value: 3, min: 0, max: 5, format: { style: 'decimal' } });
      expect(screen.getByTestId('value')).toHaveTextContent('3');
    });

    it('hands the formatted and raw value to a render prop', () => {
      render(
        <Progress.Root value={40}>
          <Progress.Value data-testid="value">
            {(formatted, value) => `${formatted} (${value})`}
          </Progress.Value>
        </Progress.Root>,
      );
      expect(screen.getByTestId('value')).toHaveTextContent('40% (40)');
    });

    it('is hidden from screen readers, which already hear the root', () => {
      renderProgress();
      expect(screen.getByTestId('value')).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('indicator', () => {
    it('is sized to the completed share of the track', () => {
      renderProgress({ value: 40 });
      expect(screen.getByTestId('indicator')).toHaveStyle({ width: '40%' });
    });

    it('measures the share against custom bounds', () => {
      renderProgress({ value: 3, min: 1, max: 5 });
      expect(screen.getByTestId('indicator')).toHaveStyle({ width: '50%' });
    });
  });

  describe('status', () => {
    it('marks a partial value as progressing', () => {
      renderProgress({ value: 40 });
      expect(screen.getByRole('progressbar')).toHaveAttribute('data-progressing');
      expect(screen.getByTestId('indicator')).toHaveAttribute('data-progressing');
    });

    it('marks a full value as complete', () => {
      renderProgress({ value: 100 });
      expect(screen.getByRole('progressbar')).toHaveAttribute('data-complete');
      expect(screen.getByTestId('indicator')).toHaveAttribute('data-complete');
    });

    it('marks a null value as indeterminate', () => {
      renderProgress({ value: null });
      expect(screen.getByRole('progressbar')).toHaveAttribute('data-indeterminate');
      expect(screen.getByTestId('track')).toHaveAttribute('data-indeterminate');
      expect(screen.getByTestId('indicator')).toHaveAttribute('data-indeterminate');
    });
  });

  describe('indeterminate', () => {
    it('leaves aria-valuenow off, which is what says the value is unknown', () => {
      renderProgress({ value: null });
      expect(screen.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow');
    });

    it('announces itself as indeterminate', () => {
      renderProgress({ value: null });
      expect(screen.getByRole('progressbar')).toHaveAttribute(
        'aria-valuetext',
        'indeterminate progress',
      );
    });

    it('renders no value text', () => {
      renderProgress({ value: null });
      expect(screen.getByTestId('value')).toBeEmptyDOMElement();
    });

    it('passes "indeterminate" to a value render prop', () => {
      render(
        <Progress.Root value={null}>
          <Progress.Value data-testid="value">{(formatted) => formatted}</Progress.Value>
        </Progress.Root>,
      );
      expect(screen.getByTestId('value')).toHaveTextContent('indeterminate');
    });

    it('leaves the indicator unsized, so the stylesheet animates it', () => {
      renderProgress({ value: null });
      const indicator = screen.getByTestId('indicator');
      expect(indicator.getAttribute('style')).toBeNull();
    });
  });

  it('takes a custom announced value', () => {
    renderProgress({
      value: 40,
      getAriaValueText: (formatted) => `${formatted} uploaded`,
    });
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '40% uploaded');
  });
});
