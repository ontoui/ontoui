import * as React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Tooltip } from '../Tooltip';
import { Truncate } from './Truncate';

/**
 * jsdom lays nothing out, so every box measures 0×0 and no text ever overflows. These
 * helpers pin the two numbers the component compares.
 */
type Metric = 'scrollWidth' | 'clientWidth' | 'scrollHeight' | 'clientHeight';

function measure(element: HTMLElement, sizes: Partial<Record<Metric, number>>) {
  for (const [metric, value] of Object.entries(sizes)) {
    Object.defineProperty(element, metric, { configurable: true, value });
  }
}

function overflowX(element: HTMLElement, overflowing = true) {
  measure(element, { scrollWidth: overflowing ? 400 : 200, clientWidth: 200 });
}

function overflowY(element: HTMLElement, overflowing = true) {
  measure(element, { scrollHeight: overflowing ? 120 : 60, clientHeight: 60 });
}

/**
 * jsdom has no `ResizeObserver`. This stub keeps every live observer so a test can replay
 * the callback after changing the pinned sizes, which is the only way to re-measure.
 */
interface StubbedObserver {
  callback: ResizeObserverCallback;
  targets: Set<Element>;
}

const observers = new Set<StubbedObserver>();

class ResizeObserverStub implements ResizeObserver {
  private readonly record: StubbedObserver;

  constructor(callback: ResizeObserverCallback) {
    this.record = { callback, targets: new Set() };
    observers.add(this.record);
  }

  observe(target: Element) {
    this.record.targets.add(target);
  }

  unobserve(target: Element) {
    this.record.targets.delete(target);
  }

  disconnect() {
    observers.delete(this.record);
  }
}

function resize() {
  act(() => {
    for (const observer of observers) {
      observer.callback([], observer as unknown as ResizeObserver);
    }
  });
}

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
});

afterAll(() => {
  vi.unstubAllGlobals();
});

afterEach(() => {
  observers.clear();
});

const PATH = '/Users/ada/projects/quarterly/report-final.pdf';

function renderTruncate(
  props: React.ComponentProps<typeof Truncate.Root> = {},
  { tooltip = true } = {},
) {
  const view = render(
    // The delay group makes the tooltip open on the first hover instead of after 600ms.
    <Tooltip.Provider delay={0} closeDelay={0}>
      <Truncate.Root data-testid="root" {...props}>
        <Truncate.Text data-testid="text">{PATH}</Truncate.Text>
        {tooltip ? <Truncate.Tooltip data-testid="tooltip" /> : null}
      </Truncate.Root>
    </Tooltip.Provider>,
  );
  return { ...view, text: screen.getByTestId('text') };
}

describe('Truncate', () => {
  it('renders the text', () => {
    renderTruncate();
    expect(screen.getByTestId('text')).toHaveTextContent(PATH);
  });

  it('applies custom classNames alongside its own', () => {
    render(
      <Truncate.Root className="custom-root" data-testid="root">
        <Truncate.Text className="custom-text" data-testid="text">
          short
        </Truncate.Text>
      </Truncate.Root>,
    );
    expect(screen.getByTestId('root')).toHaveClass('Truncate', 'custom-root');
    expect(screen.getByTestId('text')).toHaveClass(
      'Truncate-Text',
      'Truncate-Text_mode_end',
      'custom-text',
    );
  });

  it('throws when a part is used outside the root', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Truncate.Text>text</Truncate.Text>)).toThrow(
      'Truncate.Text must be rendered inside Truncate.Root.',
    );
    error.mockRestore();
  });

  it('forwards refs to the root and the text', () => {
    const root = { current: null as HTMLSpanElement | null };
    const text = { current: null as HTMLSpanElement | null };
    render(
      <Truncate.Root ref={root}>
        <Truncate.Text ref={text}>short</Truncate.Text>
      </Truncate.Root>,
    );
    expect(root.current).toBeInstanceOf(HTMLSpanElement);
    expect(text.current).toBeInstanceOf(HTMLSpanElement);
  });

  describe('measurement', () => {
    it('marks the text truncated once it stops fitting', () => {
      const { text } = renderTruncate();
      expect(text).not.toHaveAttribute('data-truncated');

      overflowX(text);
      resize();
      expect(text).toHaveAttribute('data-truncated');
      expect(screen.getByTestId('root')).toHaveAttribute('data-truncated');
    });

    it('drops the mark again once the text fits', () => {
      const { text } = renderTruncate();
      overflowX(text);
      resize();
      expect(text).toHaveAttribute('data-truncated');

      overflowX(text, false);
      resize();
      expect(text).not.toHaveAttribute('data-truncated');
    });

    it('ignores a single pixel of rounding', () => {
      const { text } = renderTruncate();
      measure(text, { scrollWidth: 201, clientWidth: 200 });
      resize();
      expect(text).not.toHaveAttribute('data-truncated');

      measure(text, { scrollWidth: 202, clientWidth: 200 });
      resize();
      expect(text).toHaveAttribute('data-truncated');
    });

    it('re-measures when the text changes', () => {
      function Changeable() {
        const [value, setValue] = React.useState('short');
        return (
          <>
            <button type="button" onClick={() => setValue(PATH)}>
              change
            </button>
            <Truncate.Root>
              <Truncate.Text data-testid="text">{value}</Truncate.Text>
            </Truncate.Root>
          </>
        );
      }
      render(<Changeable />);
      const text = screen.getByTestId('text');
      overflowX(text, false);
      resize();
      expect(text).not.toHaveAttribute('data-truncated');

      // The box does not change size, so only the re-run on new content can catch this.
      overflowX(text);
      fireEvent.click(screen.getByRole('button', { name: 'change' }));
      expect(text).toHaveAttribute('data-truncated');
    });

    it('measures height rather than width when clamped', () => {
      const { text } = renderTruncate({ mode: 'clamp' });
      overflowX(text);
      resize();
      expect(text).not.toHaveAttribute('data-truncated');

      overflowY(text);
      resize();
      expect(text).toHaveAttribute('data-truncated');
    });
  });

  describe('end mode', () => {
    it('leaves the string whole and lets CSS place the ellipsis', () => {
      const { text } = renderTruncate();
      overflowX(text);
      resize();
      expect(text).toHaveClass('Truncate-Text_mode_end');
      expect(text.textContent).toBe(PATH);
    });
  });

  describe('middle mode', () => {
    const HEAD = '/Users/ada/projects/quarterly/report-';
    const TAIL = 'final.pdf';

    it('pins the last endChars characters in their own segment', () => {
      renderTruncate({ mode: 'middle', endChars: TAIL.length });
      expect(screen.getByText(HEAD)).toHaveClass('Truncate-Start');
      expect(screen.getByText(TAIL)).toHaveClass('Truncate-End');
      // Nothing is dropped: what a selection copies is still the whole path.
      expect(screen.getByTestId('text')).toHaveTextContent(PATH);
    });

    it('measures the leading segment, since that is the box that clips', () => {
      renderTruncate({ mode: 'middle', endChars: TAIL.length });
      const text = screen.getByTestId('text');

      // Overflow on the wrapper is not what drives this mode.
      overflowX(text);
      resize();
      expect(text).not.toHaveAttribute('data-truncated');

      overflowX(screen.getByText(HEAD));
      resize();
      expect(text).toHaveAttribute('data-truncated');
    });

    it('splits on code points, not UTF-16 units', () => {
      render(
        <Truncate.Root mode="middle" endChars={2}>
          <Truncate.Text>{'ab😀🎉'}</Truncate.Text>
        </Truncate.Root>,
      );
      expect(screen.getByText('ab')).toHaveClass('Truncate-Start');
      expect(screen.getByText('😀🎉')).toHaveClass('Truncate-End');
    });

    it('keeps the whole string when endChars exceeds its length', () => {
      render(
        <Truncate.Root mode="middle" endChars={99}>
          <Truncate.Text>{'abc'}</Truncate.Text>
        </Truncate.Root>,
      );
      expect(screen.getByText('abc')).toHaveClass('Truncate-End');
    });
  });

  describe('clamp mode', () => {
    function renderClamp(props: React.ComponentProps<typeof Truncate.Root> = {}) {
      const view = render(
        <Truncate.Root mode="clamp" {...props}>
          <Truncate.Text data-testid="text">{PATH}</Truncate.Text>
          <Truncate.Toggle />
        </Truncate.Root>,
      );
      return { ...view, text: screen.getByTestId('text') };
    }

    it('exposes the line count as a custom property', () => {
      const { text } = renderClamp({ lines: 2 });
      expect(text.style.getPropertyValue('--truncate-lines')).toBe('2');
    });

    it('renders no toggle while the text fits', () => {
      renderClamp();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('renders a toggle once the text overflows', () => {
      const { text } = renderClamp();
      overflowY(text);
      resize();
      const toggle = screen.getByRole('button', { name: 'Show more' });
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(toggle).toHaveAttribute('aria-controls', text.id);
    });

    it('expands and collapses the text', async () => {
      const user = userEvent.setup();
      const { text } = renderClamp();
      overflowY(text);
      resize();

      await user.click(screen.getByRole('button', { name: 'Show more' }));
      expect(text).toHaveAttribute('data-expanded');
      expect(text).not.toHaveAttribute('data-truncated');

      await user.click(screen.getByRole('button', { name: 'Show less' }));
      expect(text).not.toHaveAttribute('data-expanded');
      expect(text).toHaveAttribute('data-truncated');
    });

    it('keeps the toggle after expanding, when nothing overflows any more', async () => {
      const user = userEvent.setup();
      const { text } = renderClamp();
      overflowY(text);
      resize();
      await user.click(screen.getByRole('button', { name: 'Show more' }));

      // Expanded, the element reports its full height and would measure as fitting — the
      // reading that would otherwise strand the reader with no way back.
      overflowY(text, false);
      resize();
      expect(screen.getByRole('button', { name: 'Show less' })).toBeInTheDocument();
    });

    it('takes a render prop for the label', () => {
      render(
        <Truncate.Root mode="clamp">
          <Truncate.Text data-testid="text">{PATH}</Truncate.Text>
          <Truncate.Toggle>{(expanded) => (expanded ? 'Less' : 'More')}</Truncate.Toggle>
        </Truncate.Root>,
      );
      overflowY(screen.getByTestId('text'));
      resize();
      expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument();
    });

    it('honours a controlled expanded state', async () => {
      const user = userEvent.setup();
      const onExpandedChange = vi.fn();
      const { text } = renderClamp({ expanded: false, onExpandedChange });
      overflowY(text);
      resize();

      await user.click(screen.getByRole('button', { name: 'Show more' }));
      expect(onExpandedChange).toHaveBeenCalledWith(true);
      // The parent owns the state, so nothing moves until it says so.
      expect(text).not.toHaveAttribute('data-expanded');
    });

    it('starts expanded when asked to', () => {
      const { text } = renderClamp({ defaultExpanded: true });
      expect(text).toHaveAttribute('data-expanded');
    });

    it('renders no toggle outside clamp mode', () => {
      render(
        <Truncate.Root mode="end">
          <Truncate.Text data-testid="text">{PATH}</Truncate.Text>
          <Truncate.Toggle />
        </Truncate.Root>,
      );
      overflowX(screen.getByTestId('text'));
      resize();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });

  describe('tooltip', () => {
    it('stays closed while the text fits', async () => {
      const user = userEvent.setup();
      const { text } = renderTruncate();
      await user.hover(text);
      expect(screen.queryByTestId('tooltip')).not.toBeInTheDocument();
    });

    it('shows the full text once it is truncated', async () => {
      const user = userEvent.setup();
      const { text } = renderTruncate();
      overflowX(text);
      resize();

      await user.hover(text);
      expect(await screen.findByTestId('tooltip')).toHaveTextContent(PATH);
    });

    it('takes its own content when given some', async () => {
      const user = userEvent.setup();
      render(
        <Tooltip.Provider delay={0} closeDelay={0}>
          <Truncate.Root>
            <Truncate.Text data-testid="text">{PATH}</Truncate.Text>
            <Truncate.Tooltip data-testid="tooltip">Open the report</Truncate.Tooltip>
          </Truncate.Root>
        </Tooltip.Provider>,
      );
      const text = screen.getByTestId('text');
      overflowX(text);
      resize();

      await user.hover(text);
      expect(await screen.findByTestId('tooltip')).toHaveTextContent('Open the report');
    });

    it('stops showing once the text is expanded', async () => {
      const user = userEvent.setup();
      render(
        <Tooltip.Provider delay={0} closeDelay={0}>
          <Truncate.Root mode="clamp">
            <Truncate.Text data-testid="text">{PATH}</Truncate.Text>
            <Truncate.Tooltip data-testid="tooltip" />
            <Truncate.Toggle />
          </Truncate.Root>
        </Tooltip.Provider>,
      );
      const text = screen.getByTestId('text');
      overflowY(text);
      resize();
      await user.click(screen.getByRole('button', { name: 'Show more' }));

      await user.hover(text);
      expect(screen.queryByTestId('tooltip')).not.toBeInTheDocument();
    });

    it('makes the text a tab stop only while it is truncated', async () => {
      const { text } = renderTruncate();
      expect(text).not.toHaveAttribute('tabindex');

      overflowX(text);
      resize();
      expect(text).toHaveAttribute('tabindex', '0');

      overflowX(text, false);
      resize();
      expect(text).not.toHaveAttribute('tabindex');
    });

    it('leaves the text unfocusable when there is no tooltip to reveal', () => {
      const { text } = renderTruncate({}, { tooltip: false });
      overflowX(text);
      resize();
      expect(text).toHaveAttribute('data-truncated');
      expect(text).not.toHaveAttribute('tabindex');
    });
  });
});
