import * as React from 'react';

import styles from './XYPad.module.css';

/** A point in the pad's coordinate space. */
export interface XYPadValue {
  x: number;
  y: number;
}

/** Which edge of the pad the largest `y` sits at. */
export type XYPadYDirection = 'up' | 'down';

type XYPadAxis = 'x' | 'y';

interface AxisConfig {
  min: number;
  max: number;
  step: number;
  largeStep: number;
}

function cx(...values: (string | false | undefined)[]): string {
  return values.filter(Boolean).join(' ');
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Snapping multiplies and adds, so `0.1 + 0.2` noise ends up in the number the consumer
 * reads back. 15 significant digits is beyond anything a step can meaningfully carry and
 * is exactly where that noise lives.
 */
function withoutFloatNoise(value: number): number {
  return Number(value.toPrecision(15));
}

/** Clamps to the axis bounds, then rounds to the nearest step off `min`. */
function snap(value: number, axis: AxisConfig): number {
  const clamped = clamp(value, axis.min, axis.max);
  if (axis.step <= 0) {
    return clamped;
  }
  const snapped = axis.min + Math.round((clamped - axis.min) / axis.step) * axis.step;
  return withoutFloatNoise(clamp(snapped, axis.min, axis.max));
}

/** Where `value` sits along the axis, as `0`–`1` from `min` to `max`. */
function fractionOf(value: number, axis: AxisConfig): number {
  const span = axis.max - axis.min;
  if (span === 0) {
    return 0;
  }
  return clamp((value - axis.min) / span, 0, 1);
}

/** A `0`–`1` fraction as a CSS percentage, without the noise `1 - 0.8` leaves behind. */
function percent(fraction: number): string {
  return `${withoutFloatNoise(fraction * 100)}%`;
}

/** A continuous axis (`step={0}`) still needs an increment for the arrow keys. */
function keyboardStep(axis: AxisConfig, large: boolean): number {
  const span = axis.max - axis.min;
  if (large) {
    return axis.largeStep > 0 ? axis.largeStep : span / 10;
  }
  return axis.step > 0 ? axis.step : span / 100;
}

interface XYPadContextValue {
  value: XYPadValue;
  xAxis: AxisConfig;
  yAxis: AxisConfig;
  yDirection: XYPadYDirection;
  disabled: boolean;
  dragging: boolean;
  labelId: string;
  nameX: string | undefined;
  nameY: string | undefined;
  controlRef: React.MutableRefObject<HTMLDivElement | null>;
  xInputRef: React.MutableRefObject<HTMLInputElement | null>;
  startDrag: (event: React.PointerEvent<HTMLDivElement>) => void;
  dragTo: (event: React.PointerEvent<HTMLDivElement>) => void;
  endDrag: (event: React.PointerEvent<HTMLDivElement>) => void;
  handleKeyDown: (event: React.KeyboardEvent<HTMLInputElement>, axis: XYPadAxis) => void;
  commitKeyboard: () => void;
  setAxisFromInput: (axis: XYPadAxis, next: number) => void;
}

const XYPadContext = React.createContext<XYPadContextValue | null>(null);

function useXYPadContext(part: string): XYPadContextValue {
  const context = React.useContext(XYPadContext);
  if (!context) {
    throw new Error(`XYPad.${part} must be rendered inside XYPad.Root.`);
  }
  return context;
}

export interface XYPadRootProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** The current point. Use when controlled. */
  value?: XYPadValue;
  /**
   * The point the pad starts at when uncontrolled.
   * @default { x: minX, y: minY }
   */
  defaultValue?: XYPadValue;
  /** Called on every change — on each pointer move while dragging, and on each key press. */
  onValueChange?: (value: XYPadValue) => void;
  /** Called once a gesture ends — on pointer release, and on key up. */
  onValueCommitted?: (value: XYPadValue) => void;
  /**
   * The value at the left edge.
   * @default 0
   */
  minX?: number;
  /**
   * The value at the right edge.
   * @default 100
   */
  maxX?: number;
  /**
   * The grid the horizontal value snaps to. `0` leaves the axis continuous.
   * @default 1
   */
  stepX?: number;
  /**
   * The horizontal increment for Shift + arrow keys and Page Up/Down.
   * @default stepX * 10
   */
  largeStepX?: number;
  /**
   * The value at the bottom edge, or the top edge when `yDirection` is `down`.
   * @default 0
   */
  minY?: number;
  /**
   * The value at the top edge, or the bottom edge when `yDirection` is `down`.
   * @default 100
   */
  maxY?: number;
  /**
   * The grid the vertical value snaps to. `0` leaves the axis continuous.
   * @default 1
   */
  stepY?: number;
  /**
   * The vertical increment for Shift + arrow keys and Page Up/Down.
   * @default stepY * 10
   */
  largeStepY?: number;
  /**
   * Which edge `maxY` sits at. `up` puts it at the top, the Cartesian convention;
   * `down` puts it at the bottom, matching CSS pixel offsets.
   * @default 'up'
   */
  yDirection?: XYPadYDirection;
  /**
   * Whether the pad is non-interactive.
   * @default false
   */
  disabled?: boolean;
  /** Form field name submitted with the horizontal value. */
  nameX?: string;
  /** Form field name submitted with the vertical value. */
  nameY?: string;
}

const Root = React.forwardRef<HTMLDivElement, XYPadRootProps>(function Root(
  {
    children,
    className,
    value: valueProp,
    defaultValue,
    onValueChange,
    onValueCommitted,
    minX = 0,
    maxX = 100,
    stepX = 1,
    largeStepX,
    minY = 0,
    maxY = 100,
    stepY = 1,
    largeStepY,
    yDirection = 'up',
    disabled = false,
    nameX,
    nameY,
    ...rest
  },
  ref,
) {
  const xAxis = React.useMemo<AxisConfig>(
    () => ({ min: minX, max: maxX, step: stepX, largeStep: largeStepX ?? stepX * 10 }),
    [minX, maxX, stepX, largeStepX],
  );
  const yAxis = React.useMemo<AxisConfig>(
    () => ({ min: minY, max: maxY, step: stepY, largeStep: largeStepY ?? stepY * 10 }),
    [minY, maxY, stepY, largeStepY],
  );

  const [uncontrolledValue, setUncontrolledValue] = React.useState<XYPadValue>(() => ({
    x: snap(defaultValue?.x ?? xAxis.min, xAxis),
    y: snap(defaultValue?.y ?? yAxis.min, yAxis),
  }));
  const [dragging, setDragging] = React.useState(false);

  const isControlled = valueProp !== undefined;
  const value = isControlled ? valueProp : uncontrolledValue;

  const controlRef = React.useRef<HTMLDivElement | null>(null);
  const xInputRef = React.useRef<HTMLInputElement | null>(null);
  const labelId = React.useId();

  // Several pointer moves can fire between two renders, so `value` — a render-time
  // snapshot — is one gesture behind by the time the next move reads it. This mirror is
  // written the moment a new point is produced and re-synced after every render, which
  // keeps both the change deduplication and the committed value honest mid-drag.
  const latestRef = React.useRef(value);
  React.useEffect(() => {
    latestRef.current = value;
  });

  // Arrow keys change the value on keydown but commit on keyup, so held keys report one
  // final point instead of one per repeat.
  const pendingKeyCommitRef = React.useRef(false);

  function setValue(next: XYPadValue) {
    const previous = latestRef.current;
    latestRef.current = next;
    if (next.x === previous.x && next.y === previous.y) {
      return;
    }
    if (!isControlled) {
      setUncontrolledValue(next);
    }
    onValueChange?.(next);
  }

  function setAxis(axis: XYPadAxis, next: number) {
    const current = latestRef.current;
    const snapped = snap(next, axis === 'x' ? xAxis : yAxis);
    setValue(axis === 'x' ? { x: snapped, y: current.y } : { x: current.x, y: snapped });
  }

  function valueFromPointer(clientX: number, clientY: number): XYPadValue {
    const rect = controlRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return latestRef.current;
    }
    const xFraction = clamp((clientX - rect.left) / rect.width, 0, 1);
    const topFraction = clamp((clientY - rect.top) / rect.height, 0, 1);
    const yFraction = yDirection === 'up' ? 1 - topFraction : topFraction;
    return {
      x: snap(xAxis.min + xFraction * (xAxis.max - xAxis.min), xAxis),
      y: snap(yAxis.min + yFraction * (yAxis.max - yAxis.min), yAxis),
    };
  }

  function startDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0) {
      return;
    }
    // Suppresses text selection and the native image drag; focus is moved explicitly below.
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDragging(true);
    setValue(valueFromPointer(event.clientX, event.clientY));
    // Leaves the keyboard where the pointer stopped rather than nowhere.
    xInputRef.current?.focus();
  }

  function dragTo(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) {
      return;
    }
    setValue(valueFromPointer(event.clientX, event.clientY));
  }

  function endDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) {
      return;
    }
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
    onValueCommitted?.(latestRef.current);
  }

  function nudge(axis: XYPadAxis, sign: number, large: boolean) {
    const config = axis === 'x' ? xAxis : yAxis;
    setAxis(axis, latestRef.current[axis] + sign * keyboardStep(config, large));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>, focusedAxis: XYPadAxis) {
    if (disabled) {
      return;
    }
    const large = event.shiftKey;
    const focusedConfig = focusedAxis === 'x' ? xAxis : yAxis;
    // The pad is one control, so both inputs answer to all four arrows — otherwise half
    // the plane would be unreachable from whichever axis holds focus.
    switch (event.key) {
      case 'ArrowLeft':
        nudge('x', -1, large);
        break;
      case 'ArrowRight':
        nudge('x', 1, large);
        break;
      case 'ArrowUp':
        nudge('y', yDirection === 'up' ? 1 : -1, large);
        break;
      case 'ArrowDown':
        nudge('y', yDirection === 'up' ? -1 : 1, large);
        break;
      case 'PageUp':
        nudge(focusedAxis, 1, true);
        break;
      case 'PageDown':
        nudge(focusedAxis, -1, true);
        break;
      case 'Home':
        setAxis(focusedAxis, focusedConfig.min);
        break;
      case 'End':
        setAxis(focusedAxis, focusedConfig.max);
        break;
      default:
        return;
    }
    // The inputs are native ranges: without this they would also apply their own
    // single-axis stepping on top of the move above.
    event.preventDefault();
    pendingKeyCommitRef.current = true;
  }

  function commitKeyboard() {
    if (!pendingKeyCommitRef.current) {
      return;
    }
    pendingKeyCommitRef.current = false;
    onValueCommitted?.(latestRef.current);
  }

  // Assistive tech can set a range input directly instead of stepping it, which arrives
  // as a change with no key press to commit on.
  function setAxisFromInput(axis: XYPadAxis, next: number) {
    if (disabled || Number.isNaN(next)) {
      return;
    }
    setAxis(axis, next);
    onValueCommitted?.(latestRef.current);
  }

  const context: XYPadContextValue = {
    value,
    xAxis,
    yAxis,
    yDirection,
    disabled,
    dragging,
    labelId,
    nameX,
    nameY,
    controlRef,
    xInputRef,
    startDrag,
    dragTo,
    endDrag,
    handleKeyDown,
    commitKeyboard,
    setAxisFromInput,
  };

  return (
    <XYPadContext.Provider value={context}>
      <div
        ref={ref}
        className={cx(styles.XYPad, className)}
        data-disabled={disabled || undefined}
        data-dragging={dragging || undefined}
        {...rest}
      >
        {children}
      </div>
    </XYPadContext.Provider>
  );
});
Root.displayName = 'XYPad.Root';

export interface XYPadLabelProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const Label = React.forwardRef<HTMLDivElement, XYPadLabelProps>(function Label(
  { children, className, ...rest },
  ref,
) {
  const { labelId, disabled } = useXYPadContext('Label');

  return (
    <div
      ref={ref}
      id={labelId}
      className={cx(styles['XYPad-Label'], className)}
      data-disabled={disabled || undefined}
      {...rest}
    >
      {children}
    </div>
  );
});
Label.displayName = 'XYPad.Label';

export interface XYPadValueProps {
  className?: string;
  style?: React.CSSProperties;
  /**
   * Renders the current point.
   * @default (value) => `${value.x}, ${value.y}`
   */
  children?: (value: XYPadValue) => React.ReactNode;
}

const Value = React.forwardRef<HTMLOutputElement, XYPadValueProps>(function Value(
  { children, className, ...rest },
  ref,
) {
  const { value } = useXYPadContext('Value');

  return (
    <output ref={ref} className={cx(styles['XYPad-Value'], className)} {...rest}>
      {children ? children(value) : `${value.x}, ${value.y}`}
    </output>
  );
});
Value.displayName = 'XYPad.Value';

export interface XYPadControlProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const Control = React.forwardRef<HTMLDivElement, XYPadControlProps>(function Control(
  { children, className, ...rest },
  ref,
) {
  const { controlRef, disabled, dragging, startDrag, dragTo, endDrag } = useXYPadContext('Control');

  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      controlRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [controlRef, ref],
  );

  return (
    <div
      ref={setRefs}
      className={cx(styles['XYPad-Control'], className)}
      data-disabled={disabled || undefined}
      data-dragging={dragging || undefined}
      onPointerDown={startDrag}
      onPointerMove={dragTo}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      {...rest}
    >
      {children}
    </div>
  );
});
Control.displayName = 'XYPad.Control';

export interface XYPadGridProps {
  className?: string;
  style?: React.CSSProperties;
  /**
   * How many columns the grid is divided into. Match it to the number of steps on the
   * horizontal axis to draw the snap positions.
   * @default 4
   */
  columns?: number;
  /**
   * How many rows the grid is divided into.
   * @default 4
   */
  rows?: number;
}

const Grid = React.forwardRef<HTMLDivElement, XYPadGridProps>(function Grid(
  { className, columns = 4, rows = 4, style, ...rest },
  ref,
) {
  const gridVariables = {
    '--xypad-grid-columns': columns,
    '--xypad-grid-rows': rows,
  } as React.CSSProperties;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cx(styles['XYPad-Grid'], className)}
      style={{ ...gridVariables, ...style }}
      {...rest}
    />
  );
});
Grid.displayName = 'XYPad.Grid';

export interface XYPadThumbProps {
  className?: string;
  style?: React.CSSProperties;
  /**
   * Accessible name for the horizontal axis, appended to `XYPad.Label`.
   * @default 'Horizontal'
   */
  xLabel?: string;
  /**
   * Accessible name for the vertical axis, appended to `XYPad.Label`.
   * @default 'Vertical'
   */
  yLabel?: string;
}

const Thumb = React.forwardRef<HTMLDivElement, XYPadThumbProps>(function Thumb(
  { className, style, xLabel = 'Horizontal', yLabel = 'Vertical', ...rest },
  ref,
) {
  const {
    value,
    xAxis,
    yAxis,
    yDirection,
    disabled,
    dragging,
    labelId,
    nameX,
    nameY,
    xInputRef,
    handleKeyDown,
    commitKeyboard,
    setAxisFromInput,
  } = useXYPadContext('Thumb');

  const xLabelId = `${labelId}-x`;
  const yLabelId = `${labelId}-y`;
  const xFraction = fractionOf(value.x, xAxis);
  const yFraction = fractionOf(value.y, yAxis);
  const topFraction = yDirection === 'up' ? 1 - yFraction : yFraction;

  return (
    <div
      ref={ref}
      className={cx(styles['XYPad-Thumb'], className)}
      data-disabled={disabled || undefined}
      data-dragging={dragging || undefined}
      style={{ left: percent(xFraction), top: percent(topFraction), ...style }}
      {...rest}
    >
      {/* One range input per axis: each value is then announced and adjustable on its own,
          and the pair submits with the form. `aria-labelledby` names the pad first, then
          the axis — a missing `XYPad.Label` simply drops out of the name. */}
      <input
        ref={xInputRef}
        type="range"
        className={styles['XYPad-Input']}
        min={xAxis.min}
        max={xAxis.max}
        step={xAxis.step > 0 ? xAxis.step : 'any'}
        value={value.x}
        name={nameX}
        disabled={disabled}
        aria-labelledby={`${labelId} ${xLabelId}`}
        onKeyDown={(event) => handleKeyDown(event, 'x')}
        onKeyUp={commitKeyboard}
        onBlur={commitKeyboard}
        onChange={(event) => setAxisFromInput('x', event.target.valueAsNumber)}
      />
      <input
        type="range"
        className={styles['XYPad-Input']}
        min={yAxis.min}
        max={yAxis.max}
        step={yAxis.step > 0 ? yAxis.step : 'any'}
        value={value.y}
        name={nameY}
        disabled={disabled}
        aria-orientation="vertical"
        aria-labelledby={`${labelId} ${yLabelId}`}
        onKeyDown={(event) => handleKeyDown(event, 'y')}
        onKeyUp={commitKeyboard}
        onBlur={commitKeyboard}
        onChange={(event) => setAxisFromInput('y', event.target.valueAsNumber)}
      />
      <span id={xLabelId} className={styles['XYPad-AxisLabel']}>
        {xLabel}
      </span>
      <span id={yLabelId} className={styles['XYPad-AxisLabel']}>
        {yLabel}
      </span>
    </div>
  );
});
Thumb.displayName = 'XYPad.Thumb';

export const XYPad = {
  Root,
  Label,
  Value,
  Control,
  Grid,
  Thumb,
};
