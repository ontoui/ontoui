import * as React from 'react';
import { Field } from '@base-ui/react/field';
import styles from './TextField.module.css';

/**
 * The animated placeholder has to be on the input before the browser paints, or the
 * field flashes empty for a frame on every mount. `useLayoutEffect` warns on the
 * server, where there is nothing to paint in the first place.
 */
const useIsomorphicLayoutEffect =
  typeof document !== 'undefined' ? React.useLayoutEffect : React.useEffect;

interface TextFieldContextValue {
  /** The placeholder driven by `TextField.AnimatedPlaceholder`, or `null` when none is mounted. */
  animatedPlaceholder: string | null;
  setAnimatedPlaceholder: (value: string | null) => void;
  /**
   * Whether the control is focused or holds a value. Either one is a reason to stop
   * animating: behind a value the placeholder is not even visible, and under the caret
   * it is a moving distraction.
   */
  controlActive: boolean;
  setControlActive: (active: boolean) => void;
}

const TextFieldContext = React.createContext<TextFieldContextValue | null>(null);

export interface TextFieldRootProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  name?: string;
  disabled?: boolean;
  invalid?: boolean;
}

const Root = React.forwardRef<HTMLDivElement, TextFieldRootProps>(function Root(
  { children, className, name, disabled, invalid, ...rest },
  ref,
) {
  const cls = [styles['TextField-Root'], className].filter(Boolean).join(' ');

  const [animatedPlaceholder, setAnimatedPlaceholder] = React.useState<string | null>(null);
  const [controlActive, setControlActive] = React.useState(false);

  const context = React.useMemo<TextFieldContextValue>(
    () => ({ animatedPlaceholder, setAnimatedPlaceholder, controlActive, setControlActive }),
    [animatedPlaceholder, controlActive],
  );

  return (
    <TextFieldContext.Provider value={context}>
      <Field.Root
        ref={ref}
        className={cls}
        name={name}
        disabled={disabled}
        invalid={invalid}
        {...rest}
      >
        {children}
      </Field.Root>
    </TextFieldContext.Provider>
  );
});
Root.displayName = 'TextField.Root';

export interface TextFieldLabelProps {
  children?: React.ReactNode;
  className?: string;
}

const Label = React.forwardRef<HTMLLabelElement, TextFieldLabelProps>(function Label(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['TextField-Label'], className].filter(Boolean).join(' ');

  return (
    <Field.Label ref={ref} className={cls} {...rest}>
      {children}
    </Field.Label>
  );
});
Label.displayName = 'TextField.Label';

export interface TextFieldControlProps {
  id?: string;
  className?: string;
  /**
   * Text shown while the control is empty. With a `TextField.AnimatedPlaceholder`
   * mounted this is what shows until the animation takes over — on the server, before
   * hydration, and when scripting is off.
   */
  placeholder?: string;
  type?: React.HTMLInputTypeAttribute;
  defaultValue?: string;
  value?: string;
  disabled?: boolean;
  required?: boolean;
  readOnly?: boolean;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  onFocus?: React.FocusEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
}

const Control = React.forwardRef<HTMLInputElement, TextFieldControlProps>(function Control(
  { className, onFocus, onBlur, ...rest },
  ref,
) {
  const cls = [styles['TextField-Control'], className].filter(Boolean).join(' ');
  const context = React.useContext(TextFieldContext);
  const setControlActive = context?.setControlActive;

  // `TextField.AnimatedPlaceholder` is a sibling, so the control reports a field in use
  // rather than being asked. The value is read off the element, which covers a
  // `defaultValue`, a controlled value and an autofill the same way.
  const setRefs = React.useCallback(
    (node: HTMLInputElement | null) => {
      if (node) {
        setControlActive?.(node.value !== '');
      }
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref, setControlActive],
  );

  return (
    <Field.Control
      ref={setRefs}
      className={cls}
      {...rest}
      // The animation owns the placeholder for as long as it is mounted.
      placeholder={context?.animatedPlaceholder ?? rest.placeholder}
      onFocus={(event) => {
        setControlActive?.(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setControlActive?.(event.target.value !== '');
        onBlur?.(event);
      }}
    />
  );
});
Control.displayName = 'TextField.Control';

/** Which part of the type-erase-retype cycle the animation is in. */
type TypingPhase = 'holding' | 'deleting' | 'typing';

interface TypingFrame {
  /** Which example is showing. Counts up without bound and is taken modulo the example count. */
  cycle: number;
  phase: TypingPhase;
  /** How many characters of the example are on screen. */
  typed: number;
}

/**
 * One step of the animation. `length` is the length of the example currently showing,
 * which is the only one the step ever needs: erasing runs down to nothing before the
 * cycle moves on, so a step never spans two examples.
 */
function nextFrame(frame: TypingFrame, length: number): TypingFrame {
  if (frame.phase === 'holding') {
    return { ...frame, phase: 'deleting' };
  }

  if (frame.phase === 'deleting') {
    const typed = frame.typed - 1;
    // Erased down to nothing: the next example starts typing itself in.
    return typed > 0 ? { ...frame, typed } : { cycle: frame.cycle + 1, phase: 'typing', typed: 0 };
  }

  const typed = frame.typed + 1;
  return typed >= length ? { ...frame, phase: 'holding', typed: length } : { ...frame, typed };
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

// Neither the server nor a host without `matchMedia` can answer, and "motion is fine" is
// the same default the CSS media query has.
function matchReducedMotion(): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(REDUCED_MOTION_QUERY)
    : null;
}

function subscribeReducedMotion(onChange: () => void): () => void {
  const query = matchReducedMotion();
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}

const getReducedMotion = (): boolean => matchReducedMotion()?.matches ?? false;
const getReducedMotionServerSnapshot = (): boolean => false;

/**
 * A typing effect is motion, and enough of it to pull the eye across a whole page. Users
 * who ask for less of it get the first example as a plain, still placeholder instead.
 */
function usePrefersReducedMotion(): boolean {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getReducedMotionServerSnapshot,
  );
}

export interface TextFieldAnimatedPlaceholderProps {
  /**
   * The examples to cycle through, typed in one character at a time. The first one is
   * also the resting text, shown whenever the animation is stopped.
   */
  examples: string[];
  /**
   * Text kept in front of every example — `"Try: "`, say — so that only the example
   * itself is retyped on each pass.
   * @default ''
   */
  prefix?: string;
  /**
   * Milliseconds between characters while an example is typed in.
   * @default 55
   */
  typeSpeed?: number;
  /**
   * Milliseconds between characters while an example is erased.
   * @default 25
   */
  deleteSpeed?: number;
  /**
   * Milliseconds a finished example stays before it is erased.
   * @default 2000
   */
  holdDuration?: number;
  /**
   * The character trailing the text, standing in for a cursor. Pass `false` for none.
   * @default '|'
   */
  caret?: string | false;
}

/**
 * Cycles example queries through the placeholder of `TextField.Control` with a typing
 * effect, to show what the field can be asked for. Renders nothing of its own.
 */
const AnimatedPlaceholder = function AnimatedPlaceholder({
  examples,
  prefix = '',
  typeSpeed = 55,
  deleteSpeed = 25,
  holdDuration = 2000,
  caret = '|',
}: TextFieldAnimatedPlaceholderProps): null {
  const context = React.useContext(TextFieldContext);
  const setAnimatedPlaceholder = context?.setAnimatedPlaceholder;
  const controlActive = context?.controlActive ?? false;
  const reducedMotion = usePrefersReducedMotion();

  const count = examples.length;
  const [frame, setFrame] = React.useState<TypingFrame>(() => ({
    cycle: 0,
    phase: 'holding',
    // Starting on a complete example means the field is never briefly blank, on the
    // server or on the first paint.
    typed: Array.from(examples[0] ?? '').length,
  }));

  // Taken modulo the count on every render rather than stored, so a shorter `examples`
  // later on cannot leave the cycle pointing past the end of it. Splitting into code
  // points rather than UTF-16 units keeps a character made of a surrogate pair from
  // being typed in as two halves of nothing.
  const current = Array.from(count > 0 ? (examples[frame.cycle % count] ?? '') : '');
  const length = current.length;
  const still = controlActive || reducedMotion || count === 0;

  // Stopping mid-word would leave a fragment on screen, and leave a screen reader
  // announcing one at focus, so the animation settles on a whole example. Adjusted
  // during render rather than in an effect: the settled frame is what the very next
  // paint needs, and a paint in between would be the fragment this avoids.
  const [wasStill, setWasStill] = React.useState(still);
  if (still !== wasStill) {
    setWasStill(still);
    if (still) {
      setFrame({ cycle: frame.cycle, phase: 'holding', typed: length });
    }
  }

  React.useEffect(() => {
    if (still) {
      return undefined;
    }
    const delay =
      frame.phase === 'holding'
        ? holdDuration
        : frame.phase === 'deleting'
          ? deleteSpeed
          : typeSpeed;

    const id = setTimeout(() => setFrame(nextFrame(frame, length)), delay);
    return () => clearTimeout(id);
  }, [deleteSpeed, frame, holdDuration, length, still, typeSpeed]);

  const text =
    count === 0
      ? null
      : prefix + current.slice(0, frame.typed).join('') + (caret && !still ? caret : '');

  // Written before paint so the first example is already on the input when the field is
  // first shown, rather than a frame after it.
  useIsomorphicLayoutEffect(() => {
    setAnimatedPlaceholder?.(text);
  }, [setAnimatedPlaceholder, text]);

  // Handing the placeholder back keeps the last frame of a removed animation from
  // shadowing whatever `TextField.Control` was given itself.
  useIsomorphicLayoutEffect(() => () => setAnimatedPlaceholder?.(null), [setAnimatedPlaceholder]);

  return null;
};
AnimatedPlaceholder.displayName = 'TextField.AnimatedPlaceholder';

export interface TextFieldDescriptionProps {
  children?: React.ReactNode;
  className?: string;
}

const Description = React.forwardRef<HTMLParagraphElement, TextFieldDescriptionProps>(
  function Description({ children, className, ...rest }, ref) {
    const cls = [styles['TextField-Description'], className].filter(Boolean).join(' ');

    return (
      <Field.Description ref={ref} className={cls} {...rest}>
        {children}
      </Field.Description>
    );
  },
);
Description.displayName = 'TextField.Description';

export interface TextFieldErrorProps {
  children?: React.ReactNode;
  className?: string;
}

const Error = React.forwardRef<HTMLDivElement, TextFieldErrorProps>(function Error(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['TextField-Error'], className].filter(Boolean).join(' ');

  return (
    <Field.Error ref={ref} className={cls} {...rest}>
      {children}
    </Field.Error>
  );
});
Error.displayName = 'TextField.Error';

export const TextField = {
  Root,
  Label,
  Control,
  AnimatedPlaceholder,
  Description,
  Error,
};
