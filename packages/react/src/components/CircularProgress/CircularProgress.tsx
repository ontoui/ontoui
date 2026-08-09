import * as React from 'react';
import { Progress as BaseProgress } from '@base-ui/react/progress';

import styles from './CircularProgress.module.css';

/** The tint of the drawn arc. */
export type CircularProgressColor = 'default' | 'success' | 'warning' | 'danger';

/** Where the task stands, mirroring the data attributes Base UI sets on a progress bar. */
type CircularProgressStatus = 'indeterminate' | 'progressing' | 'complete';

function cx(...values: (string | false | undefined)[]): string {
  return values.filter(Boolean).join(' ');
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Dash lengths are derived from π, so they carry more digits than any renderer uses.
 * Trimming them keeps the markup readable and the snapshots stable.
 */
function round(value: number): number {
  return Number(value.toPrecision(6));
}

/** The same `data-*` attributes Base UI puts on its own progress parts. */
function statusAttributes(status: CircularProgressStatus) {
  return {
    'data-indeterminate': status === 'indeterminate' ? '' : undefined,
    'data-progressing': status === 'progressing' ? '' : undefined,
    'data-complete': status === 'complete' ? '' : undefined,
  };
}

interface CircularProgressContextValue {
  size: number;
  radius: number;
  circumference: number;
  /** Where the value sits between `min` and `max`, or `null` while indeterminate. */
  fraction: number | null;
  status: CircularProgressStatus;
}

const CircularProgressContext = React.createContext<CircularProgressContextValue | null>(null);

function useCircularProgressContext(part: string): CircularProgressContextValue {
  const context = React.useContext(CircularProgressContext);
  if (!context) {
    throw new Error(`CircularProgress.${part} must be rendered inside CircularProgress.Root.`);
  }
  return context;
}

export interface CircularProgressRootProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /**
   * How much of the task is done, between `min` and `max`. `null` is indeterminate:
   * the task is running and how far along it is cannot be known.
   */
  value: number | null;
  /**
   * The value the ring is empty at.
   * @default 0
   */
  min?: number;
  /**
   * The value the ring is full at.
   * @default 100
   */
  max?: number;
  /**
   * The diameter of the ring, in pixels. The geometry is drawn from it, so it is a prop
   * rather than a stylesheet override.
   * @default 40
   */
  size?: number;
  /**
   * How thick the ring is drawn, in pixels.
   * @default 4
   */
  thickness?: number;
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
   * The tint of the drawn arc.
   * @default 'default'
   */
  color?: CircularProgressColor;
}

const Root = React.forwardRef<HTMLDivElement, CircularProgressRootProps>(function Root(
  {
    children,
    className,
    style,
    value,
    min = 0,
    max = 100,
    size = 40,
    thickness = 4,
    color = 'default',
    ...rest
  },
  ref,
) {
  // The circle is stroked on its centre line, so it has to sit half a stroke inside the box
  // or the ring is clipped by the viewBox.
  const radius = Math.max((size - thickness) / 2, 0);
  const circumference = 2 * Math.PI * radius;

  const context = React.useMemo<CircularProgressContextValue>(() => {
    const span = max - min;
    const determinate = value != null && Number.isFinite(value);
    return {
      size,
      radius,
      circumference,
      fraction: determinate ? (span === 0 ? 0 : clamp((value - min) / span, 0, 1)) : null,
      status: !determinate ? 'indeterminate' : value === max ? 'complete' : 'progressing',
    };
  }, [size, radius, circumference, value, min, max]);

  const variables = {
    '--circular-progress-size': `${size}px`,
    '--circular-progress-thickness': `${thickness}px`,
    '--circular-progress-circumference': round(circumference),
  } as React.CSSProperties;

  return (
    <BaseProgress.Root
      ref={ref}
      className={cx(styles.CircularProgress, styles[`CircularProgress_color_${color}`], className)}
      style={{ ...variables, ...style }}
      value={value}
      min={min}
      max={max}
      {...rest}
    >
      <CircularProgressContext.Provider value={context}>
        {children}
      </CircularProgressContext.Provider>
    </BaseProgress.Root>
  );
});
Root.displayName = 'CircularProgress.Root';

export interface CircularProgressLabelProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
}

const Label = React.forwardRef<HTMLSpanElement, CircularProgressLabelProps>(function Label(
  { children, className, ...rest },
  ref,
) {
  return (
    <BaseProgress.Label
      ref={ref}
      className={cx(styles['CircularProgress-Label'], className)}
      {...rest}
    >
      {children}
    </BaseProgress.Label>
  );
});
Label.displayName = 'CircularProgress.Label';

export interface CircularProgressValueProps {
  className?: string;
  style?: React.CSSProperties;
  /**
   * Renders the text. Receives the formatted value — the string `"indeterminate"` when
   * there is no value — and the raw number. Without it the formatted value is rendered
   * on its own, and nothing at all while indeterminate.
   */
  children?: (formattedValue: string | null, value: number | null) => React.ReactNode;
}

const Value = React.forwardRef<HTMLSpanElement, CircularProgressValueProps>(function Value(
  { className, ...rest },
  ref,
) {
  return (
    <BaseProgress.Value
      ref={ref}
      className={cx(styles['CircularProgress-Value'], className)}
      {...rest}
    />
  );
});
Value.displayName = 'CircularProgress.Value';

export interface CircularProgressTrackProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * The rail, and the `<svg>` the indicator is drawn into. It is decorative — the value is
 * announced by the root, which carries `role="progressbar"`.
 */
const Track = React.forwardRef<SVGSVGElement, CircularProgressTrackProps>(function Track(
  { children, className, ...rest },
  ref,
) {
  const { size, radius, status } = useCircularProgressContext('Track');
  const center = size / 2;

  return (
    <svg
      ref={ref}
      className={cx(styles['CircularProgress-Track'], className)}
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      aria-hidden="true"
      {...statusAttributes(status)}
      {...rest}
    >
      <circle className={styles['CircularProgress-Rail']} cx={center} cy={center} r={radius} />
      {children}
    </svg>
  );
});
Track.displayName = 'CircularProgress.Track';

export interface CircularProgressIndicatorProps {
  className?: string;
  style?: React.CSSProperties;
}

const Indicator = React.forwardRef<SVGCircleElement, CircularProgressIndicatorProps>(
  function Indicator({ className, style, ...rest }, ref) {
    const { size, radius, circumference, fraction, status } =
      useCircularProgressContext('Indicator');
    const center = size / 2;

    // While indeterminate the arc is animated, and a dash set here would be one more
    // declaration for the animation to have to win against.
    const dash =
      fraction === null
        ? undefined
        : {
            strokeDasharray: round(circumference),
            strokeDashoffset: round(circumference * (1 - fraction)),
          };

    return (
      <circle
        ref={ref}
        className={cx(styles['CircularProgress-Indicator'], className)}
        cx={center}
        cy={center}
        r={radius}
        style={{ ...dash, ...style }}
        {...statusAttributes(status)}
        {...rest}
      />
    );
  },
);
Indicator.displayName = 'CircularProgress.Indicator';

export const CircularProgress = {
  Root,
  Label,
  Value,
  Track,
  Indicator,
};
