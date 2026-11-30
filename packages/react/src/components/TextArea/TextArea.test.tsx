import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TextArea } from './TextArea';

/** The height of one line of text, in the layout the tests stand in for jsdom's missing one. */
const LINE = 20;

/**
 * How many characters fit on a line before the text wraps. Changing it is what a change of
 * width does to the text in a real browser.
 */
let charsPerLine = Infinity;

/**
 * jsdom lays nothing out, so every element is zero pixels tall. Auto-resizing reads the height
 * of the text off `scrollHeight`, which is stubbed here to `LINE` pixels for every line of the
 * value — a line too long for `charsPerLine` wrapping onto as many lines as it takes.
 */
function stubLayout() {
  Object.defineProperty(HTMLTextAreaElement.prototype, 'scrollHeight', {
    configurable: true,
    get(this: HTMLTextAreaElement) {
      const lines = this.value
        .split('\n')
        .reduce((count, line) => count + Math.max(1, Math.ceil(line.length / charsPerLine)), 0);
      return lines * LINE;
    },
  });
}

function unstubLayout() {
  delete (HTMLTextAreaElement.prototype as { scrollHeight?: number }).scrollHeight;
  charsPerLine = Infinity;
}

function lines(count: number): string {
  return Array.from({ length: count }, (_, index) => `line ${index + 1}`).join('\n');
}

describe('TextArea', () => {
  describe('TextArea.Root', () => {
    it('renders children', () => {
      render(
        <TextArea.Root>
          <TextArea.Control placeholder="Write something" />
        </TextArea.Root>,
      );
      expect(screen.getByPlaceholderText('Write something')).toBeInTheDocument();
    });

    it('forwards ref', () => {
      const ref = vi.fn();
      render(<TextArea.Root ref={ref} />);
      expect(ref).toHaveBeenCalled();
    });

    it('applies custom className', () => {
      render(<TextArea.Root className="custom-root" data-testid="root" />);
      expect(screen.getByTestId('root')).toHaveClass('custom-root');
    });

    it('submits the text under its name', () => {
      render(
        <TextArea.Root name="bio">
          <TextArea.Control />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveAttribute('name', 'bio');
    });

    it('disables the control', () => {
      render(
        <TextArea.Root disabled data-testid="root">
          <TextArea.Control />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox')).toBeDisabled();
      expect(screen.getByTestId('root')).toHaveAttribute('data-disabled');
    });
  });

  describe('TextArea.Label', () => {
    it('is associated with the control', () => {
      render(
        <TextArea.Root>
          <TextArea.Label>Bio</TextArea.Label>
          <TextArea.Control />
        </TextArea.Root>,
      );
      expect(screen.getByLabelText('Bio').tagName).toBe('TEXTAREA');
    });
  });

  describe('TextArea.Control', () => {
    it('renders a textarea', () => {
      render(
        <TextArea.Root>
          <TextArea.Control />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox').tagName).toBe('TEXTAREA');
    });

    it('is three rows tall by default', () => {
      render(
        <TextArea.Root>
          <TextArea.Control />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveAttribute('rows', '3');
    });

    it('takes the number of rows', () => {
      render(
        <TextArea.Root>
          <TextArea.Control rows={6} />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveAttribute('rows', '6');
    });

    it('starts with the default value', () => {
      render(
        <TextArea.Root>
          <TextArea.Control defaultValue="Hello" />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveValue('Hello');
    });

    it('takes new lines on Enter', async () => {
      render(
        <TextArea.Root>
          <TextArea.Control />
        </TextArea.Root>,
      );
      const control = screen.getByRole('textbox');
      await userEvent.type(control, 'one{Enter}two');
      expect(control).toHaveValue('one\ntwo');
    });

    it('hands the textarea change event to onChange', async () => {
      const handleChange = vi.fn();
      render(
        <TextArea.Root>
          <TextArea.Control onChange={handleChange} />
        </TextArea.Root>,
      );
      await userEvent.type(screen.getByRole('textbox'), 'a');
      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange.mock.calls[0][0].target).toBeInstanceOf(HTMLTextAreaElement);
    });

    it('shows a controlled value', () => {
      const { rerender } = render(
        <TextArea.Root>
          <TextArea.Control value="first" onChange={() => {}} />
        </TextArea.Root>,
      );
      rerender(
        <TextArea.Root>
          <TextArea.Control value="second" onChange={() => {}} />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveValue('second');
    });

    it('calls onFocus and onBlur', () => {
      const handleFocus = vi.fn();
      const handleBlur = vi.fn();
      render(
        <TextArea.Root>
          <TextArea.Control onFocus={handleFocus} onBlur={handleBlur} />
        </TextArea.Root>,
      );
      const control = screen.getByRole('textbox');
      act(() => control.focus());
      act(() => control.blur());
      expect(handleFocus).toHaveBeenCalledTimes(1);
      expect(handleBlur).toHaveBeenCalledTimes(1);
    });

    it('limits the length of the text', () => {
      render(
        <TextArea.Root>
          <TextArea.Control maxLength={140} />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveAttribute('maxlength', '140');
    });

    it('is read-only when readOnly is set', () => {
      render(
        <TextArea.Root>
          <TextArea.Control readOnly />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveAttribute('readonly');
    });

    it('forwards ref to the textarea', () => {
      const ref = { current: null as HTMLTextAreaElement | null };
      render(
        <TextArea.Root>
          <TextArea.Control ref={ref} />
        </TextArea.Root>,
      );
      expect(ref.current).toBeInstanceOf(HTMLTextAreaElement);
      expect(ref.current).toBe(screen.getByRole('textbox'));
    });

    it('applies custom className', () => {
      render(
        <TextArea.Root>
          <TextArea.Control className="custom-control" />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveClass('TextArea-Control', 'custom-control');
    });

    it('leaves the height to rows unless auto-resizing', () => {
      render(
        <TextArea.Root>
          <TextArea.Control defaultValue={lines(8)} />
        </TextArea.Root>,
      );
      const control = screen.getByRole('textbox');
      expect(control.style.height).toBe('');
      expect(control).not.toHaveClass('TextArea-Control_autoResize');
      expect(screen.getAllByRole('textbox', { hidden: true })).toEqual([control]);
    });
  });

  describe('TextArea.Control autoResize', () => {
    beforeEach(stubLayout);
    afterEach(() => {
      unstubLayout();
      vi.unstubAllGlobals();
    });

    it('grows to fit the text it starts with', () => {
      render(
        <TextArea.Root>
          <TextArea.Control autoResize rows={2} defaultValue={lines(5)} />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox').style.height).toBe(`${5 * LINE}px`);
    });

    it('is never shorter than rows', () => {
      render(
        <TextArea.Root>
          <TextArea.Control autoResize rows={3} defaultValue="short" />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox').style.height).toBe(`${3 * LINE}px`);
    });

    it('grows as lines are typed', async () => {
      render(
        <TextArea.Root>
          <TextArea.Control autoResize rows={2} />
        </TextArea.Root>,
      );
      const control = screen.getByRole('textbox');
      expect(control.style.height).toBe(`${2 * LINE}px`);

      await userEvent.type(control, 'one{Enter}two{Enter}three');
      expect(control.style.height).toBe(`${3 * LINE}px`);
    });

    it('counts a trailing new line, where the caret is', async () => {
      render(
        <TextArea.Root>
          <TextArea.Control autoResize rows={1} />
        </TextArea.Root>,
      );
      const control = screen.getByRole('textbox');
      await userEvent.type(control, 'one{Enter}');
      expect(control.style.height).toBe(`${2 * LINE}px`);
    });

    it('follows a controlled value, both ways', () => {
      function Field({ value }: { value: string }) {
        return (
          <TextArea.Root>
            <TextArea.Control autoResize rows={1} value={value} onChange={() => {}} />
          </TextArea.Root>
        );
      }

      const { rerender } = render(<Field value={lines(2)} />);
      const control = screen.getByRole('textbox');
      expect(control.style.height).toBe(`${2 * LINE}px`);

      rerender(<Field value={lines(6)} />);
      expect(control.style.height).toBe(`${6 * LINE}px`);

      rerender(<Field value={lines(3)} />);
      expect(control.style.height).toBe(`${3 * LINE}px`);
    });

    it('settles on the value a controlled parent keeps, not one it turns down', () => {
      render(
        <TextArea.Root>
          <TextArea.Control autoResize rows={1} value={lines(2)} onChange={() => {}} />
        </TextArea.Root>,
      );
      const control = screen.getByRole('textbox');
      fireEvent.change(control, { target: { value: lines(9) } });
      expect(control).toHaveValue(lines(2));
      expect(control.style.height).toBe(`${2 * LINE}px`);
    });

    it('stops at maxRows and lets the rest scroll', () => {
      render(
        <TextArea.Root>
          <TextArea.Control autoResize rows={2} maxRows={4} defaultValue={lines(10)} />
        </TextArea.Root>,
      );
      const control = screen.getByRole('textbox');
      expect(control.style.height).toBe(`${4 * LINE}px`);
      expect(control.style.overflowY).toBe('');
    });

    it('hides the overflow while the text fits', () => {
      render(
        <TextArea.Root>
          <TextArea.Control autoResize rows={2} maxRows={4} defaultValue={lines(3)} />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox').style.overflowY).toBe('hidden');
    });

    it('does not let maxRows shrink it below rows', () => {
      render(
        <TextArea.Root>
          <TextArea.Control autoResize rows={4} maxRows={2} defaultValue={lines(10)} />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox').style.height).toBe(`${4 * LINE}px`);
    });

    it('hides the drag handle', () => {
      render(
        <TextArea.Root>
          <TextArea.Control autoResize />
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveClass('TextArea-Control_autoResize');
    });

    it('measures in a copy hidden from assistive tech, focus and the form', () => {
      render(
        <TextArea.Root name="bio">
          <TextArea.Control autoResize />
        </TextArea.Root>,
      );
      const control = screen.getByRole('textbox');
      const [shadow] = screen
        .getAllByRole('textbox', { hidden: true })
        .filter((textarea) => textarea !== control);

      expect(shadow).toBeDefined();
      expect(shadow).toHaveAttribute('aria-hidden', 'true');
      expect(shadow).toHaveAttribute('tabindex', '-1');
      expect(shadow).not.toHaveAttribute('name');
      expect(shadow).not.toHaveAttribute('id');
    });

    it('hands the height back to rows when turned off', () => {
      function Field({ autoResize }: { autoResize: boolean }) {
        return (
          <TextArea.Root>
            <TextArea.Control autoResize={autoResize} rows={2} defaultValue={lines(5)} />
          </TextArea.Root>
        );
      }

      const { rerender } = render(<Field autoResize />);
      const control = screen.getByRole('textbox');
      expect(control.style.height).toBe(`${5 * LINE}px`);

      rerender(<Field autoResize={false} />);
      expect(control.style.height).toBe('');
      expect(control.style.overflowY).toBe('');
      expect(screen.getAllByRole('textbox', { hidden: true })).toEqual([control]);
    });

    it('re-measures when its width changes, and only then', () => {
      let report: ResizeObserverCallback | undefined;
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: ResizeObserverCallback) {
            report = callback;
          }
          observe() {}
          disconnect() {}
        },
      );
      vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
        callback(0);
        return 1;
      });
      vi.stubGlobal('cancelAnimationFrame', () => {});

      function resizeTo(width: number) {
        const entry = { contentRect: { width } } as ResizeObserverEntry;
        act(() => report?.([entry], {} as ResizeObserver));
      }

      render(
        <TextArea.Root>
          <TextArea.Control autoResize rows={1} defaultValue="0123456789" />
        </TextArea.Root>,
      );
      const control = screen.getByRole('textbox');
      resizeTo(300);
      expect(control.style.height).toBe(`${LINE}px`);

      // Narrower, the ten characters wrap onto two lines.
      charsPerLine = 5;
      resizeTo(150);
      expect(control.style.height).toBe(`${2 * LINE}px`);

      // A report at the same width is the control's own change of height, and is left alone.
      charsPerLine = 2;
      resizeTo(150);
      expect(control.style.height).toBe(`${2 * LINE}px`);
    });
  });

  describe('TextArea.Description', () => {
    it('describes the control', () => {
      render(
        <TextArea.Root>
          <TextArea.Label>Bio</TextArea.Label>
          <TextArea.Control />
          <TextArea.Description>Shown on your profile.</TextArea.Description>
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Shown on your profile.');
    });
  });

  describe('TextArea.Error', () => {
    it('marks the field invalid and shows the message', () => {
      render(
        <TextArea.Root invalid data-testid="root">
          <TextArea.Control />
          <TextArea.Error>Tell us a little about yourself.</TextArea.Error>
        </TextArea.Root>,
      );
      expect(screen.getByTestId('root')).toHaveAttribute('data-invalid');
      expect(screen.getByRole('textbox')).toHaveAttribute('data-invalid');
      expect(screen.getByText('Tell us a little about yourself.')).toBeInTheDocument();
    });

    it('stays hidden while the field is valid', () => {
      render(
        <TextArea.Root>
          <TextArea.Control />
          <TextArea.Error>Tell us a little about yourself.</TextArea.Error>
        </TextArea.Root>,
      );
      expect(screen.queryByText('Tell us a little about yourself.')).not.toBeInTheDocument();
    });

    it('describes the control while shown', () => {
      render(
        <TextArea.Root invalid>
          <TextArea.Control />
          <TextArea.Error>Tell us a little about yourself.</TextArea.Error>
        </TextArea.Root>,
      );
      expect(screen.getByRole('textbox')).toHaveAccessibleDescription(
        'Tell us a little about yourself.',
      );
    });
  });
});
