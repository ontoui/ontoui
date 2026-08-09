import * as React from 'react';

import styles from './Chip.module.css';

export type ChipColor = 'default' | 'success' | 'warning' | 'danger';

export interface ChipRootProps {
  children?: React.ReactNode;
  id?: string;
  className?: string;
  color?: ChipColor;
  /** Accessible name. Pair with `role="img"` when the chip has no `Chip.Text`. */
  'aria-label'?: string;
  role?: string;
}

const Root = React.forwardRef<HTMLSpanElement, ChipRootProps>(function Root(
  { children, className, color = 'default', ...rest },
  ref,
) {
  const cls = [styles.Chip, styles[`Chip_color_${color}`], className].filter(Boolean).join(' ');

  return (
    <span ref={ref} className={cls} {...rest}>
      {children}
    </span>
  );
});
Root.displayName = 'Chip.Root';

export interface ChipIconProps {
  children?: React.ReactNode;
  className?: string;
}

const Icon = React.forwardRef<HTMLSpanElement, ChipIconProps>(function Icon(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['Chip-Icon'], className].filter(Boolean).join(' ');

  return (
    <span ref={ref} className={cls} aria-hidden="true" {...rest}>
      {children}
    </span>
  );
});
Icon.displayName = 'Chip.Icon';

export interface ChipTextProps {
  children?: React.ReactNode;
  className?: string;
}

const Text = React.forwardRef<HTMLSpanElement, ChipTextProps>(function Text(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['Chip-Text'], className].filter(Boolean).join(' ');

  return (
    <span ref={ref} className={cls} {...rest}>
      {children}
    </span>
  );
});
Text.displayName = 'Chip.Text';

export const Chip = {
  Root,
  Icon,
  Text,
};
