import * as React from 'react';

import styles from './Callout.module.css';

export type CalloutColor = 'default' | 'success' | 'warning' | 'danger';

export interface CalloutRootProps {
  children?: React.ReactNode;
  id?: string;
  className?: string;
  color?: CalloutColor;
  /** Use `status` or `alert` when the callout appears in response to a user action. */
  role?: string;
}

const Root = React.forwardRef<HTMLDivElement, CalloutRootProps>(function Root(
  { children, className, color = 'default', ...rest },
  ref,
) {
  const cls = [styles.Callout, styles[`Callout_color_${color}`], className]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={ref} className={cls} {...rest}>
      {children}
    </div>
  );
});
Root.displayName = 'Callout.Root';

export interface CalloutIconProps {
  children?: React.ReactNode;
  className?: string;
}

const Icon = React.forwardRef<HTMLSpanElement, CalloutIconProps>(function Icon(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['Callout-Icon'], className].filter(Boolean).join(' ');

  return (
    <span ref={ref} className={cls} aria-hidden="true" {...rest}>
      {children}
    </span>
  );
});
Icon.displayName = 'Callout.Icon';

export interface CalloutTextProps {
  children?: React.ReactNode;
  className?: string;
}

const Text = React.forwardRef<HTMLDivElement, CalloutTextProps>(function Text(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['Callout-Text'], className].filter(Boolean).join(' ');

  return (
    <div ref={ref} className={cls} {...rest}>
      {children}
    </div>
  );
});
Text.displayName = 'Callout.Text';

export const Callout = {
  Root,
  Icon,
  Text,
};
