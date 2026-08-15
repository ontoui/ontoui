import * as React from 'react';
import { Button as BaseButton } from '@base-ui/react/button';

import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary';

export type ButtonType = 'button' | 'submit' | 'reset';

export interface ButtonRootProps {
  children?: React.ReactNode;
  id?: string;
  className?: string;
  variant?: ButtonVariant;
  /** What the button does inside a form. Defaults to `button`, which submits nothing. */
  type?: ButtonType;
  disabled?: boolean;
  /** Accessible name. Required when the button has no `Button.Text`. */
  'aria-label'?: string;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onFocus?: (event: React.FocusEvent<HTMLButtonElement>) => void;
  onBlur?: (event: React.FocusEvent<HTMLButtonElement>) => void;
}

const Root = React.forwardRef<HTMLButtonElement, ButtonRootProps>(function Root(
  { children, className, variant = 'primary', type = 'button', disabled = false, ...rest },
  ref,
) {
  const cls = [styles.Button, styles[`Button_variant_${variant}`], className]
    .filter(Boolean)
    .join(' ');

  return (
    <BaseButton ref={ref} className={cls} type={type} disabled={disabled} {...rest}>
      <span className={styles.ButtonInner}>{children}</span>
    </BaseButton>
  );
});
Root.displayName = 'Button.Root';

export interface ButtonIconProps {
  children?: React.ReactNode;
  className?: string;
}

const Icon = React.forwardRef<HTMLSpanElement, ButtonIconProps>(function Icon(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['Button-Icon'], className].filter(Boolean).join(' ');

  return (
    <span ref={ref} className={cls} aria-hidden="true" {...rest}>
      {children}
    </span>
  );
});
Icon.displayName = 'Button.Icon';

export interface ButtonTextProps {
  children?: React.ReactNode;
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
