import * as React from 'react';
import { Field } from '@base-ui/react/field';
import styles from './TextArea.module.css';

/**
 * An auto-resizing control has to be at its height before the browser paints, or it shows at the
 * height of `rows` for a frame and then jumps. `useLayoutEffect` warns on the server, where there
 * is nothing to paint in the first place.
 */
const useIsomorphicLayoutEffect =
  typeof document !== 'undefined' ? React.useLayoutEffect : React.useEffect;

function cx(...classNames: (string | undefined)[]): string {
  return classNames.filter(Boolean).join(' ');
}

/**
 * Whether `TextArea.Root` was marked `invalid`. Base UI marks the field from that prop but shows
 * `Field.Error` only for a failed validation, so `TextArea.Error` reads this to show itself for
 * the prop as well.
 */
const InvalidContext = React.createContext(false);

/**
 * The hidden copy of the control that auto-resizing measures in. It has the control's class, so
 * its font, line height and horizontal padding are the control's, and its own vertical padding is
 * taken off so that what it reports is the height of the text alone.
 *
 * It is taken out of the flow and given no height, so it moves nothing around it and adds nothing
 * to what its container can scroll.
 */
const SHADOW_STYLE: React.CSSProperties = {
  position: 'absolute',
  visibility: 'hidden',
  overflow: 'hidden',
  height: 0,
  paddingTop: 0,
  paddingBottom: 0,
  pointerEvents: 'none',
};

function px(value: string): number {
  return parseFloat(value) || 0;
}

/**
 * Sets an auto-resizing control to the height its text needs, held between `rows` and `maxRows`
 * lines.
 *
 * The text is laid out in `shadow` rather than in the control. Reading how tall the control's
 * own text is means collapsing the control first, and for that moment the page is shorter: a page
 * scrolled to the bottom is pulled up to fit, and it stays there once the height is put back.
 */
function fitHeight(
  control: HTMLTextAreaElement,
  shadow: HTMLTextAreaElement,
  rows: number,
  maxRows: number | undefined,
): void {
  const style = window.getComputedStyle(control);
  const chrome =
    px(style.paddingTop) +
    px(style.paddingBottom) +
    px(style.borderTopWidth) +
    px(style.borderBottomWidth);

  shadow.style.width = style.width;
  // A newline at the very end opens a line the browser does not always count until something
  // is on it, and that line is where the caret is.
  shadow.value = control.value.endsWith('\n') ? `${control.value} ` : control.value;
  const measured = shadow.scrollHeight;

  // `scrollHeight` is a whole number of pixels, and a line seldom is — it is 19.6px at the size
  // the control is set in. Read off the computed style it is exact; only a `normal` line height,
  // which has no length to read, is measured instead.
  let lineHeight = parseFloat(style.lineHeight);
  if (!lineHeight) {
    shadow.value = 'x';
    lineHeight = shadow.scrollHeight;
  }

  // Text that comes to within a pixel of a whole number of lines is taken to be exactly that
  // many, which is what rounding left it short of. The control is then as tall as one with that
  // many `rows`, and text exactly `maxRows` lines long is not mistaken for text that overflows.
  const lines = Math.round(measured / lineHeight);
  const textHeight = Math.abs(lines * lineHeight - measured) < 1 ? lines * lineHeight : measured;

  const minHeight = rows * lineHeight;
  // A cap below the starting height would shrink the control as soon as it is typed in.
  const maxHeight = maxRows === undefined ? Infinity : Math.max(maxRows, rows) * lineHeight;
  const height = Math.min(Math.max(textHeight, minHeight), maxHeight);

  control.style.height = `${height + chrome}px`;
  // While the text fits there is nothing to scroll, and hiding the overflow keeps a scrollbar
  // from flashing up in the moment between a new line being typed and the control growing to it.
  control.style.overflowY = textHeight > maxHeight ? '' : 'hidden';
}

export interface TextAreaRootProps {
  children?: React.ReactNode;
  /** Appended to the class list on the root, after its own classes. */
  className?: string;
  style?: React.CSSProperties;
  /** The name the text is submitted under, as part of a form. */
  name?: string;
  /**
   * Whether the field ignores the user. It is dimmed, and the text cannot be edited or focused.
   * @default false
   */
  disabled?: boolean;
  /**
   * Whether the field is marked as invalid: the control takes the error colour and
   * `TextArea.Error` is shown.
   * @default false
   */
  invalid?: boolean;
}

const Root = React.forwardRef<HTMLDivElement, TextAreaRootProps>(function Root(
  { children, className, name, disabled, invalid, ...rest },
  ref,
) {
  return (
    <InvalidContext.Provider value={invalid ?? false}>
      <Field.Root
        ref={ref}
        className={cx(styles['TextArea-Root'], className)}
        name={name}
        disabled={disabled}
        invalid={invalid}
        {...rest}
      >
        {children}
      </Field.Root>
    </InvalidContext.Provider>
  );
});
Root.displayName = 'TextArea.Root';

export interface TextAreaLabelProps {
  children?: React.ReactNode;
  /** Appended to the class list on the label, after its own classes. */
  className?: string;
}

const Label = React.forwardRef<HTMLLabelElement, TextAreaLabelProps>(function Label(
  { children, className, ...rest },
  ref,
) {
  return (
    <Field.Label ref={ref} className={cx(styles['TextArea-Label'], className)} {...rest}>
      {children}
    </Field.Label>
  );
});
Label.displayName = 'TextArea.Label';

export interface TextAreaControlProps {
  id?: string;
  /** Appended to the class list on the `<textarea>`, after its own classes. */
  className?: string;
  /** Text shown while the control is empty. */
  placeholder?: string;
  /** The text the control starts with, when it keeps its own state. */
  defaultValue?: string;
  /**
   * The text in the control. Pass it together with `onChange` to control the text from outside;
   * leave it out and the control keeps its own state.
   */
  value?: string;
  /**
   * How many lines tall the control is. With `autoResize`, this is the height it starts at and
   * never shrinks below.
   * @default 3
   */
  rows?: number;
  /**
   * Whether the control grows as lines are added and shrinks as they are removed, so all of the
   * text stays in view without scrolling. The drag handle is hidden, since the height is no
   * longer the user's to set.
   * @default false
   */
  autoResize?: boolean;
  /**
   * The most lines an `autoResize` control grows to. Past it, the text scrolls inside the control.
   * Leave it out to let the control grow with no limit. Has no effect without `autoResize`.
   */
  maxRows?: number;
  /** The most characters the control accepts. Typing and pasting stop at it. */
  maxLength?: number;
  disabled?: boolean;
  required?: boolean;
  readOnly?: boolean;
  onChange?: React.ChangeEventHandler<HTMLTextAreaElement>;
  onFocus?: React.FocusEventHandler<HTMLTextAreaElement>;
  onBlur?: React.FocusEventHandler<HTMLTextAreaElement>;
}

/**
 * `Field.Control` is typed for the `<input>` it renders by default. Rendered as a `<textarea>`,
 * the events it hands to these are the textarea's own, so they are passed through as what they
 * really are rather than as input events.
 */
type InputHandlers = Pick<React.ComponentProps<'input'>, 'onChange' | 'onFocus' | 'onBlur'>;

const Control = React.forwardRef<HTMLTextAreaElement, TextAreaControlProps>(function Control(
  { className, rows = 3, autoResize = false, maxRows, onChange, onFocus, onBlur, ...rest },
  ref,
) {
  const cls = cx(styles['TextArea-Control'], className);
  const controlRef = React.useRef<HTMLTextAreaElement | null>(null);
  const shadowRef = React.useRef<HTMLTextAreaElement | null>(null);

  const setRefs = React.useCallback(
    (node: HTMLTextAreaElement | null) => {
      controlRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref],
  );

  const syncHeight = React.useCallback(() => {
    if (controlRef.current && shadowRef.current) {
      fitHeight(controlRef.current, shadowRef.current, rows, maxRows);
    }
  }, [rows, maxRows]);

  // On every render rather than on a change of `value`, since more than the value decides the
  // height: `rows`, `maxRows`, and a `className` that changes the font all arrive the same way. A
  // controlled value is already in the control by the time this runs.
  useIsomorphicLayoutEffect(() => {
    if (autoResize) {
      syncHeight();
    }
  });

  // Taking `autoResize` off hands the height back to `rows` and the drag handle.
  useIsomorphicLayoutEffect(() => {
    const control = controlRef.current;
    if (!autoResize || !control) {
      return undefined;
    }
    return () => {
      control.style.height = '';
      control.style.overflowY = '';
    };
  }, [autoResize]);

  // A narrower control wraps its text onto more lines. Only a change of width is acted on — the
  // height is this component's own doing — and the new height is set on the next frame, since
  // resizing an element while its resize is being reported makes the browser report an error.
  React.useEffect(() => {
    const control = controlRef.current;
    if (!autoResize || !control || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    let width: number | undefined;
    let frame = 0;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry || entry.contentRect.width === width) {
        return;
      }
      width = entry.contentRect.width;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(syncHeight);
    });

    observer.observe(control);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [autoResize, syncHeight]);

  const handlers = {
    onChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
      // Only text the control keeps itself is measured here. A controlled value is measured when
      // it comes back as a prop, on the next render — and one the parent turns down never comes
      // back, so the control is never fitted to text React is about to take out again.
      if (autoResize && rest.value === undefined) {
        syncHeight();
      }
      onChange?.(event);
    },
    onFocus,
    onBlur,
  } as unknown as InputHandlers;

  return (
    <>
      <Field.Control
        ref={setRefs}
        render={<textarea rows={rows} />}
        className={cx(cls, autoResize ? styles['TextArea-Control_autoResize'] : undefined)}
        {...rest}
        {...handlers}
      />
      {autoResize && (
        <textarea
          ref={shadowRef}
          className={cls}
          style={SHADOW_STYLE}
          aria-hidden
          tabIndex={-1}
          readOnly
        />
      )}
    </>
  );
});
Control.displayName = 'TextArea.Control';

export interface TextAreaDescriptionProps {
  children?: React.ReactNode;
  /** Appended to the class list on the description, after its own classes. */
  className?: string;
}

const Description = React.forwardRef<HTMLParagraphElement, TextAreaDescriptionProps>(
  function Description({ children, className, ...rest }, ref) {
    return (
      <Field.Description
        ref={ref}
        className={cx(styles['TextArea-Description'], className)}
        {...rest}
      >
        {children}
      </Field.Description>
    );
  },
);
Description.displayName = 'TextArea.Description';

export interface TextAreaErrorProps {
  children?: React.ReactNode;
  /** Appended to the class list on the error message, after its own classes. */
  className?: string;
  /**
   * Shows the message for one `ValidityState` key only — `"valueMissing"` when a `required`
   * field is left empty, say. Defaults to showing whenever the field fails validation or
   * `TextArea.Root` is `invalid`.
   */
  match?: boolean | keyof ValidityState;
}

const Error = React.forwardRef<HTMLDivElement, TextAreaErrorProps>(function Error(
  { children, className, match, ...rest },
  ref,
) {
  const invalid = React.useContext(InvalidContext);

  return (
    <Field.Error
      ref={ref}
      className={cx(styles['TextArea-Error'], className)}
      match={match ?? (invalid || undefined)}
      {...rest}
    >
      {children}
    </Field.Error>
  );
});
Error.displayName = 'TextArea.Error';

export const TextArea = {
  Root,
  Label,
  Control,
  Description,
  Error,
};
