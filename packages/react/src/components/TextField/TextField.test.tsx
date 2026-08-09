import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TextField, type TextFieldAnimatedPlaceholderProps } from './TextField';

/**
 * jsdom has no `matchMedia`, which the component already treats as "motion is fine".
 * Reduced motion therefore has to be stubbed in to be tested at all.
 */
function stubReducedMotion(matches: boolean) {
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

describe('TextField', () => {
  describe('TextField.Root', () => {
    it('renders children', () => {
      render(
        <TextField.Root>
          <TextField.Control placeholder="Enter text" />
        </TextField.Root>,
      );
      expect(screen.getByPlaceholderText('Enter text')).toBeInTheDocument();
    });

    it('forwards ref', () => {
      const ref = vi.fn();
      render(<TextField.Root ref={ref} />);
      expect(ref).toHaveBeenCalled();
    });

    it('applies custom className', () => {
      render(<TextField.Root className="custom-root" data-testid="root" />);
      expect(screen.getByTestId('root')).toHaveClass('custom-root');
    });
  });

  describe('TextField.Label', () => {
    it('renders label text', () => {
      render(
        <TextField.Root>
          <TextField.Label>Email</TextField.Label>
        </TextField.Root>,
      );
      expect(screen.getByText('Email')).toBeInTheDocument();
    });

    it('is associated with control', () => {
      render(
        <TextField.Root>
          <TextField.Label>Username</TextField.Label>
          <TextField.Control placeholder="username" />
        </TextField.Root>,
      );
      expect(screen.getByLabelText('Username')).toBeInTheDocument();
    });
  });

  describe('TextField.Control', () => {
    it('renders an input element', () => {
      render(
        <TextField.Root>
          <TextField.Control />
        </TextField.Root>,
      );
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('forwards onChange handler', async () => {
      const handleChange = vi.fn();
      render(
        <TextField.Root>
          <TextField.Control onChange={handleChange} />
        </TextField.Root>,
      );
      await userEvent.type(screen.getByRole('textbox'), 'a');
      expect(handleChange).toHaveBeenCalled();
    });

    it('is disabled when disabled prop is set', async () => {
      const handleChange = vi.fn();
      render(
        <TextField.Root>
          <TextField.Control disabled onChange={handleChange} />
        </TextField.Root>,
      );
      const input = screen.getByRole('textbox');
      expect(input).toBeDisabled();
    });

    it('forwards ref', () => {
      const ref = vi.fn();
      render(
        <TextField.Root>
          <TextField.Control ref={ref} />
        </TextField.Root>,
      );
      expect(ref).toHaveBeenCalled();
    });

    it('renders with placeholder', () => {
      render(
        <TextField.Root>
          <TextField.Control placeholder="Search…" />
        </TextField.Root>,
      );
      expect(screen.getByPlaceholderText('Search…')).toBeInTheDocument();
    });
  });

  describe('TextField.AnimatedPlaceholder', () => {
    const EXAMPLES = ['ab', 'cd'];
    const STEP = 10;
    const TIMING = { typeSpeed: STEP, deleteSpeed: STEP, holdDuration: 10 * STEP };

    /**
     * Every step of the animation is a state update whose effect schedules the next
     * timer, and that effect only runs once `act` flushes — so the clock has to be moved
     * one step at a time or the whole advance collapses into a single step.
     */
    function advance(ms: number) {
      for (let elapsed = 0; elapsed < ms; elapsed += STEP) {
        act(() => vi.advanceTimersByTime(STEP));
      }
    }

    function mountAnimated(props: Partial<TextFieldAnimatedPlaceholderProps> = {}) {
      render(
        <TextField.Root>
          <TextField.Label>Search</TextField.Label>
          <TextField.AnimatedPlaceholder examples={EXAMPLES} caret={false} {...TIMING} {...props} />
          <TextField.Control />
        </TextField.Root>,
      );
      return screen.getByRole('textbox');
    }

    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    });

    it('shows the first example complete on mount', () => {
      expect(mountAnimated()).toHaveAttribute('placeholder', 'ab');
    });

    it('erases the example and types in the next one', () => {
      const input = mountAnimated();

      advance(TIMING.holdDuration);
      advance(TIMING.deleteSpeed);
      expect(input).toHaveAttribute('placeholder', 'a');

      advance(TIMING.deleteSpeed);
      expect(input).toHaveAttribute('placeholder', '');

      advance(TIMING.typeSpeed);
      expect(input).toHaveAttribute('placeholder', 'c');

      advance(TIMING.typeSpeed);
      expect(input).toHaveAttribute('placeholder', 'cd');
    });

    it('cycles back to the first example after the last one', () => {
      const input = mountAnimated();

      // Two passes, each one a hold, two characters erased and two typed back in.
      advance(2 * (TIMING.holdDuration + 4 * STEP));
      expect(input).toHaveAttribute('placeholder', 'ab');
    });

    it('keeps the prefix in place while the example is retyped', () => {
      const input = mountAnimated({ prefix: 'Try: ' });
      expect(input).toHaveAttribute('placeholder', 'Try: ab');

      advance(TIMING.holdDuration + 2 * TIMING.deleteSpeed);
      expect(input).toHaveAttribute('placeholder', 'Try: ');
    });

    it('trails a caret while animating', () => {
      const input = mountAnimated({ caret: '|' });
      expect(input).toHaveAttribute('placeholder', 'ab|');

      advance(TIMING.holdDuration + TIMING.deleteSpeed);
      expect(input).toHaveAttribute('placeholder', 'a|');
    });

    it('settles on the whole example when the control is focused', () => {
      const input = mountAnimated({ caret: '|' });

      advance(TIMING.holdDuration + TIMING.deleteSpeed);
      expect(input).toHaveAttribute('placeholder', 'a|');

      act(() => input.focus());
      expect(input).toHaveAttribute('placeholder', 'ab');

      // Focused, the placeholder stays put however long the field is left alone.
      advance(10 * TIMING.holdDuration);
      expect(input).toHaveAttribute('placeholder', 'ab');
    });

    it('resumes when an empty control is blurred', () => {
      const input = mountAnimated();

      act(() => input.focus());
      act(() => input.blur());
      advance(TIMING.holdDuration + TIMING.deleteSpeed);
      expect(input).toHaveAttribute('placeholder', 'a');
    });

    it('stays stopped once the control holds a value', () => {
      const input = mountAnimated();

      act(() => input.focus());
      fireEvent.change(input, { target: { value: 'x' } });
      act(() => input.blur());

      advance(10 * TIMING.holdDuration);
      expect(input).toHaveAttribute('placeholder', 'ab');
    });

    it('does not animate behind a value it is mounted with', () => {
      render(
        <TextField.Root>
          <TextField.AnimatedPlaceholder examples={EXAMPLES} caret={false} {...TIMING} />
          <TextField.Control defaultValue="typed" />
        </TextField.Root>,
      );
      const input = screen.getByRole('textbox');

      advance(10 * TIMING.holdDuration);
      expect(input).toHaveAttribute('placeholder', 'ab');
    });

    it('shows a still first example under prefers-reduced-motion', () => {
      stubReducedMotion(true);
      const input = mountAnimated({ caret: '|' });

      expect(input).toHaveAttribute('placeholder', 'ab');
      advance(10 * TIMING.holdDuration);
      expect(input).toHaveAttribute('placeholder', 'ab');
    });

    it('leaves the control placeholder alone when there are no examples', () => {
      render(
        <TextField.Root>
          <TextField.AnimatedPlaceholder examples={[]} />
          <TextField.Control placeholder="Search" />
        </TextField.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'Search');
    });

    it('hands the placeholder back to the control when unmounted', () => {
      function Wrapper({ animated }: { animated: boolean }) {
        return (
          <TextField.Root>
            {animated && <TextField.AnimatedPlaceholder examples={EXAMPLES} caret={false} />}
            <TextField.Control placeholder="Search" />
          </TextField.Root>
        );
      }

      const { rerender } = render(<Wrapper animated />);
      expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'ab');

      rerender(<Wrapper animated={false} />);
      expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'Search');
    });
  });

  describe('TextField.Description', () => {
    it('renders description text', () => {
      render(
        <TextField.Root>
          <TextField.Description>Helper text</TextField.Description>
        </TextField.Root>,
      );
      expect(screen.getByText('Helper text')).toBeInTheDocument();
    });
  });

  describe('TextField.Error', () => {
    it('marks the root as invalid when invalid prop is set', () => {
      render(
        <TextField.Root invalid data-testid="root">
          <TextField.Error>This field is required</TextField.Error>
        </TextField.Root>,
      );
      expect(screen.getByTestId('root')).toHaveAttribute('data-invalid');
    });
  });
});
