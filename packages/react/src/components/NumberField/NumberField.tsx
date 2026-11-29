import * as React from 'react';
import { Field } from '@base-ui/react/field';
import { NumberField as BaseNumberField } from '@base-ui/react/number-field';
import styles from './NumberField.module.css';

export type NumberFieldScrubDirection = 'horizontal' | 'vertical';

// `Field.Error` shows itself based on the input's own `ValidityState`, so an `invalid` set from
// outside — server-side validation, a form library — would leave the message hidden. Root
// publishes `invalid` here so `Error` can force the message open in that case.
const InvalidContext = React.createContext(false);

export interface NumberFieldRootProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** The id of the input element. */
  id?: string;
  name?: string;
  /** The raw numeric value of the field. `null` when the input is empty. */
  value?: number | null;
  defaultValue?: number;
  min?: number;
  max?: number;
  /** Amount to change by with the buttons, arrow keys, and scrubbing. */
  step?: number | 'any';
  /** Amount to change by when the shift key is held. */
  largeStep?: number;
  /** Amount to change by when the meta key is held. */
  smallStep?: number;
  /** `Intl.NumberFormat` options used to format the displayed value. */
  format?: Intl.NumberFormatOptions;
  /** Defaults to the user's runtime locale. */
  locale?: Intl.LocalesArgument;
  /** Whether the mouse wheel changes the value while the input is focused and hovered. */
  allowWheelScrub?: boolean;
  /** Whether the value snaps to the nearest step when incrementing or decrementing. */
  snapOnStep?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  onValueChange?: React.ComponentPropsWithoutRef<typeof BaseNumberField.Root>['onValueChange'];
  onValueCommitted?: React.ComponentPropsWithoutRef<
    typeof BaseNumberField.Root
  >['onValueCommitted'];
}

// Base UI's `NumberField.Root` reads `name`, `disabled` and `invalid` from an enclosing
// `Field.Root`, which is also what wires `Label`, `Description` and `Error` to the input.
// Rendering both here keeps that composition an implementation detail: the consumer sees a
// single `NumberField.Root`, styled and sized through the outer element.
const Root = React.forwardRef<HTMLDivElement, NumberFieldRootProps>(function Root(
  {
    children,
    className,
    style,
    id,
    name,
    value,
    defaultValue,
    min,
    max,
    step,
    largeStep,
    smallStep,
    format,
    locale,
    allowWheelScrub,
    snapOnStep,
    disabled,
    readOnly,
    required,
    invalid,
    onValueChange,
    onValueCommitted,
    ...rest
  },
  ref,
) {
  const cls = [styles['NumberField-Root'], className].filter(Boolean).join(' ');

  return (
    <InvalidContext.Provider value={invalid ?? false}>
      <Field.Root
        ref={ref}
        className={cls}
        style={style}
        name={name}
        disabled={disabled}
        invalid={invalid}
        {...rest}
      >
        <BaseNumberField.Root
          className={styles['NumberField-Layout']}
          id={id}
          value={value}
          defaultValue={defaultValue}
          min={min}
          max={max}
          step={step}
          largeStep={largeStep}
          smallStep={smallStep}
          format={format}
          locale={locale}
          allowWheelScrub={allowWheelScrub}
          snapOnStep={snapOnStep}
          readOnly={readOnly}
          required={required}
          onValueChange={onValueChange}
          onValueCommitted={onValueCommitted}
        >
          {children}
        </BaseNumberField.Root>
      </Field.Root>
    </InvalidContext.Provider>
  );
});
Root.displayName = 'NumberField.Root';

export interface NumberFieldLabelProps {
  children?: React.ReactNode;
  className?: string;
}

const Label = React.forwardRef<HTMLLabelElement, NumberFieldLabelProps>(function Label(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['NumberField-Label'], className].filter(Boolean).join(' ');

  return (
    <Field.Label ref={ref} className={cls} {...rest}>
      {children}
    </Field.Label>
  );
});
Label.displayName = 'NumberField.Label';

export interface NumberFieldGroupProps {
  children?: React.ReactNode;
  className?: string;
}

const Group = React.forwardRef<HTMLDivElement, NumberFieldGroupProps>(function Group(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['NumberField-Group'], className].filter(Boolean).join(' ');

  return (
    <BaseNumberField.Group ref={ref} className={cls} {...rest}>
      {children}
    </BaseNumberField.Group>
  );
});
Group.displayName = 'NumberField.Group';

export interface NumberFieldInputProps {
  className?: string;
  placeholder?: string;
  /** Takes focus as soon as the input is rendered. */
  autoFocus?: boolean;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  'aria-label'?: string;
  /** Names the input after an element elsewhere on the page, such as a column header. */
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, NumberFieldInputProps>(function Input(
  { className, ...rest },
  ref,
) {
  const cls = [styles['NumberField-Input'], className].filter(Boolean).join(' ');

  return <BaseNumberField.Input ref={ref} className={cls} {...rest} />;
});
Input.displayName = 'NumberField.Input';

export interface NumberFieldDecrementProps {
  /** Overrides the default minus icon. */
  children?: React.ReactNode;
  className?: string;
}

const Decrement = React.forwardRef<HTMLButtonElement, NumberFieldDecrementProps>(function Decrement(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['NumberField-Decrement'], className].filter(Boolean).join(' ');

  return (
    <BaseNumberField.Decrement ref={ref} className={cls} {...rest}>
      {children ?? (
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M2.5 6h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}
    </BaseNumberField.Decrement>
  );
});
Decrement.displayName = 'NumberField.Decrement';

export interface NumberFieldIncrementProps {
  /** Overrides the default plus icon. */
  children?: React.ReactNode;
  className?: string;
}

const Increment = React.forwardRef<HTMLButtonElement, NumberFieldIncrementProps>(function Increment(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['NumberField-Increment'], className].filter(Boolean).join(' ');

  return (
    <BaseNumberField.Increment ref={ref} className={cls} {...rest}>
      {children ?? (
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path
            d="M6 2.5v7M2.5 6h7"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      )}
    </BaseNumberField.Increment>
  );
});
Increment.displayName = 'NumberField.Increment';

export interface NumberFieldScrubAreaProps {
  children?: React.ReactNode;
  className?: string;
  /** Axis the pointer must move along to change the value. */
  direction?: NumberFieldScrubDirection;
  /** Pixels the pointer must move before the value changes. Higher is less sensitive. */
  pixelSensitivity?: number;
  /** Distance the cursor may travel from the center before it loops back around. */
  teleportDistance?: number;
}

// Scrubbing takes a pointer lock, which hides the real cursor, so the replacement cursor is
// rendered here rather than left to the consumer. Base UI skips the lock on Safari, where it
// would shift the layout; the area still scrubs there, with the native cursor visible.
const ScrubArea = React.forwardRef<HTMLSpanElement, NumberFieldScrubAreaProps>(function ScrubArea(
  { children, className, direction = 'horizontal', ...rest },
  ref,
) {
  const cls = [
    styles['NumberField-ScrubArea'],
    styles[`NumberField-ScrubArea_direction_${direction}`],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <BaseNumberField.ScrubArea ref={ref} className={cls} direction={direction} {...rest}>
      {children}
      <BaseNumberField.ScrubAreaCursor className={styles['NumberField-ScrubAreaCursor']}>
        <svg width="26" height="14" viewBox="0 0 26 14" fill="none">
          <path
            d="M1 7L6.5 2.5V5.5H19.5V2.5L25 7L19.5 11.5V8.5H6.5V11.5L1 7Z"
            fill="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      </BaseNumberField.ScrubAreaCursor>
    </BaseNumberField.ScrubArea>
  );
});
ScrubArea.displayName = 'NumberField.ScrubArea';

export interface NumberFieldDescriptionProps {
  children?: React.ReactNode;
  className?: string;
}

const Description = React.forwardRef<HTMLParagraphElement, NumberFieldDescriptionProps>(
  function Description({ children, className, ...rest }, ref) {
    const cls = [styles['NumberField-Description'], className].filter(Boolean).join(' ');

    return (
      <Field.Description ref={ref} className={cls} {...rest}>
        {children}
      </Field.Description>
    );
  },
);
Description.displayName = 'NumberField.Description';

export interface NumberFieldErrorProps {
  children?: React.ReactNode;
  className?: string;
  /**
   * Shows the message for one `ValidityState` key — `"rangeOverflow"` when the value is above
   * `max`, say. Defaults to showing whenever the field fails validation or `Root` is `invalid`.
   */
  match?: boolean | keyof ValidityState;
}

const Error = React.forwardRef<HTMLDivElement, NumberFieldErrorProps>(function Error(
  { children, className, match, ...rest },
  ref,
) {
  const cls = [styles['NumberField-Error'], className].filter(Boolean).join(' ');
  const invalid = React.useContext(InvalidContext);

  return (
    <Field.Error ref={ref} className={cls} match={match ?? (invalid || undefined)} {...rest}>
      {children}
    </Field.Error>
  );
});
Error.displayName = 'NumberField.Error';

export const NumberField = {
  Root,
  Label,
  Group,
  Decrement,
  Input,
  Increment,
  ScrubArea,
  Description,
  Error,
};
