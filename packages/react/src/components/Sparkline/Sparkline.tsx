import * as React from 'react';

import styles from './Sparkline.module.css';

/** The tint the marks are drawn in. */
export type SparklineColor = 'default' | 'success' | 'warning' | 'danger';

/** Which point `Sparkline.Spot` marks. A number is an index into `data`. */
export type SparklineSpotPoint = 'first' | 'last' | 'min' | 'max' | number;

/** Where the series ended up relative to where it started. */
export type SparklineDirection = 'up' | 'down' | 'flat';

function cx(...values: (string | false | undefined)[]): string {
  return values.filter(Boolean).join(' ');
}

/**
 * Coordinates are pixels inside a box the size of a line of text, so hundredths are already
 * finer than any renderer resolves. Trimming them keeps the path data readable and the tests
 * legible — and turns `-0` back into `0`.
 */
function round(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** A value that can be plotted. Everything else in `data` is a gap. */
function isPlottable(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** One plotted point. Gaps hold `null` in their place, so `index` always matches `data`. */
interface SparklinePoint {
  /** Position in `data`. */
  index: number;
  value: number;
  x: number;
  y: number;
}

/** What the series looks like as a whole, for wording its accessible name. */
export interface SparklineSummary {
  /** The plottable values, in order, with gaps dropped. */
  values: number[];
  /** How many of them there are. */
  count: number;
  first: number | null;
  last: number | null;
  min: number | null;
  max: number | null;
  /** `last` against `first`, or `null` when nothing is plottable. */
  direction: SparklineDirection | null;
  /** Formats a number with the root's `format` and `locale`. */
  format: (value: number) => string;
}

interface SparklineContextValue {
  /** The drawing area, already inset by `padding`. */
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** One point per entry in `data`, `null` where the value was a gap. */
  points: (SparklinePoint | null)[];
  /** Runs of adjacent points with no gap between them — one shape each. */
  segments: SparklinePoint[][];
  /** The width of one point's share of the drawing area, which bars are cut from. */
  band: number;
  /** The value marks are anchored to, and where it sits vertically. */
  baseline: number;
  baselineY: number;
  /** The left edge of a bar's band. */
  bandX: (index: number) => number;
  valueY: (value: number) => number;
  summary: SparklineSummary;
}

const SparklineContext = React.createContext<SparklineContextValue | null>(null);

function useSparklineContext(part: string): SparklineContextValue {
  const context = React.useContext(SparklineContext);
  if (!context) {
    throw new Error(`Sparkline.${part} must be rendered inside Sparkline.Root.`);
  }
  return context;
}

function describe(summary: SparklineSummary): string {
  const { count, first, last, min, max, direction, format } = summary;
  if (count === 0 || first === null || last === null || min === null || max === null) {
    return 'Sparkline: no data';
  }
  if (count === 1) {
    return `Sparkline: one point, ${format(first)}`;
  }
  const trend =
    direction === 'up' ? 'trending up' : direction === 'down' ? 'trending down' : 'flat';
  return (
    `Sparkline: ${count} points, from ${format(first)} to ${format(last)}, ${trend}` +
    ` (low ${format(min)}, high ${format(max)})`
  );
}

export interface SparklineRootProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /**
   * The series, oldest first and evenly spaced. `null` — and any value that is not a finite
   * number — is a gap: it keeps its place along the horizontal axis and is not drawn.
   */
  data: readonly (number | null | undefined)[];
  /**
   * The width of the box, in pixels. The geometry is drawn from it, so it is a prop rather
   * than a stylesheet override.
   * @default 80
   */
  width?: number;
  /**
   * The height of the box, in pixels.
   * @default 20
   */
  height?: number;
  /**
   * How much room is kept inside the box, in pixels, so strokes and markers at the extremes
   * are not clipped by the edge.
   * @default 3
   */
  padding?: number;
  /**
   * The value at the bottom of the drawing area.
   * @default the smallest value in `data`
   */
  min?: number;
  /**
   * The value at the top of the drawing area.
   * @default the largest value in `data`
   */
  max?: number;
  /**
   * The value bars stand on, areas fill down to, and `Sparkline.Baseline` is drawn at.
   * @default `0` when the range spans it, and the bottom of the range otherwise
   */
  baseline?: number;
  /**
   * The tint the marks are drawn in.
   * @default 'default'
   */
  color?: SparklineColor;
  /** `Intl.NumberFormat` options for the numbers in the accessible name. */
  format?: Intl.NumberFormatOptions;
  /**
   * The locale those numbers are formatted in.
   * @default the runtime locale
   */
  locale?: Intl.LocalesArgument;
  /**
   * The accessible name, worded from a summary of the series. Without it the name reads
   * "Sparkline: 12 points, from 18 to 46, trending up (low 12, high 51)". Pass `aria-hidden`
   * instead when the same numbers are already written next to the chart.
   */
  getAriaLabel?: (summary: SparklineSummary) => string;
}

/**
 * The `<svg>` the marks are drawn into, and the scale they share. It carries the accessible
 * name: the parts inside it are shapes, and none of them is announced on its own.
 */
const Root = React.forwardRef<SVGSVGElement, SparklineRootProps>(function Root(
  {
    children,
    className,
    style,
    data,
    width = 80,
    height = 20,
    padding = 3,
    min: minProp,
    max: maxProp,
    baseline: baselineProp,
    color = 'default',
    format,
    locale,
    getAriaLabel,
    ...rest
  },
  ref,
) {
  const formatValue = React.useMemo(() => {
    const formatter = new Intl.NumberFormat(locale as Intl.LocalesArgument, format);
    return (value: number) => formatter.format(value);
  }, [locale, format]);

  const context = React.useMemo<SparklineContextValue>(() => {
    const left = padding;
    const top = padding;
    const right = Math.max(width - padding, padding);
    const bottom = Math.max(height - padding, padding);
    const innerWidth = right - left;
    const innerHeight = bottom - top;

    const values = data.filter(isPlottable);
    const dataMin = values.length ? Math.min(...values) : 0;
    const dataMax = values.length ? Math.max(...values) : 0;
    const min = minProp ?? dataMin;
    const max = maxProp ?? dataMax;
    const span = max - min;

    // A flat series has no range to spread over, so it runs through the middle rather than
    // pinning to an edge, where it would read as the bottom of a scale it does not have.
    const valueY = (value: number) =>
      span === 0 ? top + innerHeight / 2 : bottom - ((value - min) / span) * innerHeight;

    const count = data.length;
    const band = count === 0 ? 0 : innerWidth / count;
    // Points sit on the edges, so the first and last land on the box; bars are cut from bands,
    // so they sit half a band in. Both are published — a mark uses whichever it is drawn from.
    const pointX = (index: number) =>
      count <= 1 ? left + innerWidth / 2 : left + (index / (count - 1)) * innerWidth;

    const points = data.map((value, index) =>
      isPlottable(value) ? { index, value, x: pointX(index), y: valueY(value) } : null,
    );

    const segments: SparklinePoint[][] = [];
    for (const point of points) {
      if (!point) {
        if (segments.length && segments[segments.length - 1].length) segments.push([]);
        continue;
      }
      if (!segments.length) segments.push([]);
      segments[segments.length - 1].push(point);
    }

    const baseline = baselineProp ?? (min <= 0 && 0 <= max ? 0 : min);
    const first = values.length ? values[0] : null;
    const last = values.length ? values[values.length - 1] : null;

    return {
      left,
      top,
      right,
      bottom,
      points,
      segments: segments.filter((segment) => segment.length),
      band,
      baseline,
      // Marks are drawn from the baseline, so it has to stay inside the box however far
      // outside the range it was asked to sit.
      baselineY: clamp(valueY(baseline), top, bottom),
      bandX: (index: number) => left + band * index,
      valueY,
      summary: {
        values,
        count: values.length,
        first,
        last,
        min: values.length ? dataMin : null,
        max: values.length ? dataMax : null,
        direction:
          first === null || last === null
            ? null
            : last > first
              ? 'up'
              : last < first
                ? 'down'
                : 'flat',
        format: formatValue,
      },
    };
  }, [data, width, height, padding, minProp, maxProp, baselineProp, formatValue]);

  return (
    <svg
      ref={ref}
      className={cx(styles.Sparkline, styles[`Sparkline_color_${color}`], className)}
      style={style}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={getAriaLabel ? getAriaLabel(context.summary) : describe(context.summary)}
      {...rest}
    >
      <SparklineContext.Provider value={context}>{children}</SparklineContext.Provider>
    </svg>
  );
});
Root.displayName = 'Sparkline.Root';

/**
 * A run of points as one subpath. A run of one is drawn as a zero-length line, which a round
 * cap renders as a dot — an isolated reading between two gaps is still a reading.
 */
function segmentPath(segment: SparklinePoint[]): string {
  const head = `M${round(segment[0].x)} ${round(segment[0].y)}`;
  if (segment.length === 1) return `${head} L${round(segment[0].x)} ${round(segment[0].y)}`;
  return segment
    .slice(1)
    .reduce((path, point) => `${path} L${round(point.x)} ${round(point.y)}`, head);
}

export interface SparklineLineProps {
  className?: string;
  style?: React.CSSProperties;
}

/** The series as a stroked path. Gaps break it, rather than being bridged over. */
const Line = React.forwardRef<SVGPathElement, SparklineLineProps>(function Line(
  { className, ...rest },
  ref,
) {
  const { segments } = useSparklineContext('Line');
  if (!segments.length) return null;

  return (
    <path
      ref={ref}
      className={cx(styles['Sparkline-Line'], className)}
      d={segments.map(segmentPath).join(' ')}
      {...rest}
    />
  );
});
Line.displayName = 'Sparkline.Line';

export interface SparklineAreaProps {
  className?: string;
  style?: React.CSSProperties;
}

/**
 * The band between the series and the baseline, filled. It reads as weight under the line, so
 * it belongs before `Sparkline.Line` in the markup — SVG paints in document order.
 */
const Area = React.forwardRef<SVGPathElement, SparklineAreaProps>(function Area(
  { className, ...rest },
  ref,
) {
  const { segments, baselineY } = useSparklineContext('Area');
  // A run of one point encloses no width, so there is no area to fill under it.
  const filled = segments.filter((segment) => segment.length > 1);
  if (!filled.length) return null;

  const d = filled
    .map((segment) => {
      // The shape opens and closes on the baseline, so the run itself is all line commands —
      // a second `M` here would start a subpath and leave the left edge unfilled.
      const base = round(baselineY);
      const run = segment.map((point) => `L${round(point.x)} ${round(point.y)}`).join(' ');
      return `M${round(segment[0].x)} ${base} ${run} L${round(segment[segment.length - 1].x)} ${base} Z`;
    })
    .join(' ');

  return <path ref={ref} className={cx(styles['Sparkline-Area'], className)} d={d} {...rest} />;
});
Area.displayName = 'Sparkline.Area';

export interface SparklineBarsProps {
  className?: string;
  style?: React.CSSProperties;
  /**
   * The gap between neighbouring bars, in pixels. It is given up before the bar is, so a
   * dense series still keeps hairline bars rather than losing them to the gap.
   * @default 2
   */
  gap?: number;
  /**
   * The corner radius of a bar, in pixels. Capped at half the bar so it cannot bulge.
   * @default 1
   */
  radius?: number;
}

/**
 * The series as bars standing on the baseline. Use them for counts and amounts — quantities
 * that are read one at a time — and a line for a trend that is read as a shape.
 */
const Bars = React.forwardRef<SVGGElement, SparklineBarsProps>(function Bars(
  { className, gap = 2, radius = 1, ...rest },
  ref,
) {
  const { points, band, bandX, baselineY } = useSparklineContext('Bars');

  // Below a pixel of band there is nothing left to take a gap out of, and a bar that rounds
  // away is worse than one that touches its neighbour.
  const barWidth = band <= 1 ? band : Math.max(band - gap, 1);

  return (
    <g ref={ref} className={cx(styles['Sparkline-Bars'], className)} {...rest}>
      {points.map((point) => {
        if (!point) return null;
        // A value sitting on the baseline has no height at all. It is still a reading, so it
        // keeps a hairline stub instead of disappearing between the bars around it — drawn on
        // the side the bar would have grown towards.
        const offset = point.y - baselineY;
        const barHeight = Math.max(Math.abs(offset), 1);
        const top = offset <= 0 ? baselineY - barHeight : baselineY;
        return (
          <rect
            key={point.index}
            className={styles['Sparkline-Bar']}
            x={round(bandX(point.index) + (band - barWidth) / 2)}
            y={round(top)}
            width={round(barWidth)}
            height={round(barHeight)}
            rx={round(Math.min(radius, barWidth / 2, barHeight / 2))}
          />
        );
      })}
    </g>
  );
});
Bars.displayName = 'Sparkline.Bars';

export interface SparklineSpotProps {
  className?: string;
  style?: React.CSSProperties;
  /**
   * Which point is marked. `first` and `last` are the first and last plottable values, so a
   * series that ends in a gap still marks the last reading there was. A number is an index
   * into `data`, and marks nothing when that entry is a gap.
   * @default 'last'
   */
  point?: SparklineSpotPoint;
  /**
   * The radius of the dot, in pixels. Keep `padding` at least this much, or a dot at the top
   * or bottom of the range is clipped by the edge of the box.
   * @default 2
   */
  r?: number;
}

/**
 * A dot on one point — where the series ended up, or how far it reached. Positioned from the
 * line's points, so pair it with `Sparkline.Line` rather than with bars.
 */
const Spot = React.forwardRef<SVGCircleElement, SparklineSpotProps>(function Spot(
  { className, point = 'last', r = 2, ...rest },
  ref,
) {
  const { points } = useSparklineContext('Spot');
  const drawn = points.filter((candidate): candidate is SparklinePoint => candidate !== null);
  if (!drawn.length) return null;

  let marked: SparklinePoint | undefined;
  if (typeof point === 'number') {
    marked = drawn.find((candidate) => candidate.index === point);
  } else if (point === 'first') {
    marked = drawn[0];
  } else if (point === 'last') {
    marked = drawn[drawn.length - 1];
  } else {
    // Ties go to the earliest reading, so the mark does not jump when a value recurs.
    marked = drawn.reduce((best, candidate) =>
      point === 'min'
        ? candidate.value < best.value
          ? candidate
          : best
        : candidate.value > best.value
          ? candidate
          : best,
    );
  }
  if (!marked) return null;

  return (
    <circle
      ref={ref}
      className={cx(styles['Sparkline-Spot'], className)}
      cx={round(marked.x)}
      cy={round(marked.y)}
      r={r}
      {...rest}
    />
  );
});
Spot.displayName = 'Sparkline.Spot';

export interface SparklineBaselineProps {
  className?: string;
  style?: React.CSSProperties;
  /**
   * The value the line is drawn at.
   * @default the root's `baseline`
   */
  value?: number;
}

/**
 * A rule across the drawing area — zero, a target, an average. It is the only thing in a
 * sparkline that says what the height of a mark is measured against, so add it whenever the
 * series crosses something that matters.
 */
const Baseline = React.forwardRef<SVGLineElement, SparklineBaselineProps>(function Baseline(
  { className, value, ...rest },
  ref,
) {
  const { left, right, top, bottom, baselineY, valueY } = useSparklineContext('Baseline');
  const y = value === undefined ? baselineY : clamp(valueY(value), top, bottom);

  return (
    <line
      ref={ref}
      className={cx(styles['Sparkline-Baseline'], className)}
      x1={round(left)}
      x2={round(right)}
      y1={round(y)}
      y2={round(y)}
      {...rest}
    />
  );
});
Baseline.displayName = 'Sparkline.Baseline';

export const Sparkline = {
  Root,
  Line,
  Area,
  Bars,
  Spot,
  Baseline,
};
