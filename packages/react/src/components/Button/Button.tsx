import * as React from 'react';
import { Button as BaseButton } from '@base-ui/react/button';

import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary';

export type ButtonType = 'button' | 'submit' | 'reset';

export interface ButtonRootProps {
  /**
   * What the button shows. Pass `Button.Text`, `Button.Icon`, or both — they are laid out in
   * the order they are written, so the icon leads or trails depending on where you put it.
   * Content that names neither part is read as a label and wrapped in `Button.Text`.
   */
  children?: React.ReactNode;
  /** Identifies the button to other elements. */
  id?: string;
  /** Appended to the class list on the `<button>`, after the component's own classes. */
  className?: string;
  /**
   * How much weight the button carries. `primary` is the main action on a screen; `secondary`
   * is for everything standing alongside it.
   * @default 'primary'
   */
  variant?: ButtonVariant;
  /**
   * What the button does inside a form. `submit` submits it, `reset` returns its fields to
   * their initial values, and `button` does neither.
   * @default 'button'
   */
  type?: ButtonType;
  /**
   * Whether the button is disabled. A disabled button ignores clicks and is skipped by the
   * tab order.
   * @default false
   */
  disabled?: boolean;
  /** Called when the button is activated, by a click or by Enter or Space on the keyboard. */
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** Called when the button takes focus. */
  onFocus?: (event: React.FocusEvent<HTMLButtonElement>) => void;
  /** Called when the button loses focus. */
  onBlur?: (event: React.FocusEvent<HTMLButtonElement>) => void;
}

/**
 * Whether the content is already written as the button's own parts. A button holding no
 * `Button.Text` is laid out as icon-only — a square the height of the button — so content that
 * names none of the parts is given a `Button.Text` of its own rather than left to be squeezed
 * into that square. This is what lets the parts that render a button in passing, such as
 * `Modal.Trigger`, take their label as plain children.
 */
function hasParts(children: React.ReactNode[]): boolean {
  return children.some(
    (child) => React.isValidElement(child) && (child.type === Icon || child.type === Text),
  );
}

const Root = React.forwardRef<HTMLButtonElement, ButtonRootProps>(function Root(
  { children, className, variant = 'primary', type = 'button', disabled = false, ...rest },
  ref,
) {
  const cls = [styles.Button, styles[`Button_variant_${variant}`], className]
    .filter(Boolean)
    .join(' ');

  // `toArray` drops the nulls and booleans a conditional leaves behind, so an empty button
  // stays empty instead of gaining a label with nothing in it.
  const content = React.Children.toArray(children);
  const inner = content.length > 0 && !hasParts(content) ? <Text>{children}</Text> : children;

  return (
    <BaseButton ref={ref} className={cls} type={type} disabled={disabled} {...rest}>
      <span className={styles.ButtonInner}>{inner}</span>
    </BaseButton>
  );
});
Root.displayName = 'Button.Root';

export interface ButtonIconProps {
  /** The icon itself — an inline `<svg>` or a component from an icon library. */
  children?: React.ReactNode;
  /** Appended to the class list on the icon's `<span>`, after the component's own classes. */
  className?: string;
}

const Icon = React.forwardRef<HTMLSpanElement, ButtonIconProps>(function Icon(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['Button-Icon'], className].filter(Boolean).join(' ');

  return (
    <span ref={ref} className={cls} {...rest}>
      {children}
    </span>
  );
});
Icon.displayName = 'Button.Icon';

export interface ButtonTextProps {
  /** The label. A word or two naming the action the button performs. */
  children?: React.ReactNode;
  /** Appended to the class list on the label's `<span>`, after the component's own classes. */
  className?: string;
}

const Text = React.forwardRef<HTMLSpanElement, ButtonTextProps>(function Text(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['Button-Text'], className].filter(Boolean).join(' ');

  return (
    <span ref={ref} className={cls} {...rest}>
      {children}
    </span>
  );
});
Text.displayName = 'Button.Text';

export const Button = {
  Root,
  Icon,
  Text,
};
