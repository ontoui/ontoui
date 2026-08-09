import * as React from 'react';
import { Progress as BaseProgress } from '@base-ui/react/progress';

import styles from './Progress.module.css';

/** The tint of the filled part of the bar. */
export type ProgressColor = 'default' | 'success' | 'warning' | 'danger';

function cx(...values: (string | false | undefined)[]): string {
  return values.filter(Boolean).join(' ');
}

export interface ProgressRootProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /**
   * How much of the task is done, between `min` and `max`. `null` is indeterminate:
   * the task is running and how far along it is cannot be known.
   */
  value: number | null;
  /**
   * The value the bar is empty at.
   * @default 0
   */
  min?: number;
  /**
   * The value the bar is full at.
   * @default 100
   */
  max?: number;
  /**
   * `Intl.NumberFormat` options for the displayed and announced value. Without it the
   * value is read as a percentage of 100, so pass one whenever `min` and `max` are not
   * `0`–`100`.
   */
  format?: Intl.NumberFormatOptions;
  /**
   * The locale the value is formatted in.
   * @default the runtime locale
   */
  locale?: Intl.LocalesArgument;
  /** The announced value, when the formatted number alone does not describe it. */
  getAriaValueText?: (formattedValue: string | null, value: number | null) => string;
  /**
   * The tint of the filled part of the bar.
   * @default 'default'
   */
  color?: ProgressColor;
}

const Root = React.forwardRef<HTMLDivElement, ProgressRootProps>(function Root(
  { children, className, color = 'default', ...rest },
  ref,
) {
  return (
    <BaseProgress.Root
      ref={ref}
      className={cx(styles.Progress, styles[`Progress_color_${color}`], className)}
      {...rest}
    >
      {children}
    </BaseProgress.Root>
  );
});
Root.displayName = 'Progress.Root';

export interface ProgressLabelProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
}

const Label = React.forwardRef<HTMLSpanElement, ProgressLabelProps>(function Label(
  { children, className, ...rest },
  ref,
) {
  return (
    <BaseProgress.Label ref={ref} className={cx(styles['Progress-Label'], className)} {...rest}>
      {children}
    </BaseProgress.Label>
  );
});
Label.displayName = 'Progress.Label';

export interface ProgressValueProps {
  className?: string;
  style?: React.CSSProperties;
  /**
   * Renders the text. Receives the formatted value — the string `"indeterminate"` when
   * there is no value — and the raw number. Without it the formatted value is rendered
   * on its own, and nothing at all while indeterminate.
   */
  children?: (formattedValue: string | null, value: number | null) => React.ReactNode;
}

const Value = React.forwardRef<HTMLSpanElement, ProgressValueProps>(function Value(
  { className, ...rest },
  ref,
) {
  return (
    <BaseProgress.Value ref={ref} className={cx(styles['Progress-Value'], className)} {...rest} />
  );
});
Value.displayName = 'Progress.Value';

export interface ProgressTrackProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const Track = React.forwardRef<HTMLDivElement, ProgressTrackProps>(function Track(
  { children, className, ...rest },
  ref,
) {
  return (
    <BaseProgress.Track ref={ref} className={cx(styles['Progress-Track'], className)} {...rest}>
      {children}
    </BaseProgress.Track>
  );
});
Track.displayName = 'Progress.Track';

export interface ProgressIndicatorProps {
  className?: string;
  style?: React.CSSProperties;
}

const Indicator = React.forwardRef<HTMLDivElement, ProgressIndicatorProps>(function Indicator(
  { className, ...rest },
  ref,
) {
  return (
    <BaseProgress.Indicator
      ref={ref}
      className={cx(styles['Progress-Indicator'], className)}
      {...rest}
    />
  );
});
Indicator.displayName = 'Progress.Indicator';

export const Progress = {
  Root,
  Label,
  Value,
  Track,
  Indicator,
};
