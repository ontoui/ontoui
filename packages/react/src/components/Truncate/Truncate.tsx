import * as React from 'react';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';

import { Tooltip, type TooltipSide } from '../Tooltip';
import styles from './Truncate.module.css';

/**
 * How the text is shortened when it does not fit.
 *
 * `end` and `clamp` let the browser place the ellipsis. `middle` splits the string in two
 * and pins the tail, so the characters that tell two similar values apart survive.
 */
export type TruncateMode = 'end' | 'middle' | 'clamp';

function cx(...values: (string | false | undefined)[]): string {
  return values.filter(Boolean).join(' ');
}

/**
 * Whether the text is clipped has to be known before the browser paints, or the tooltip
 * and the toggle appear a frame late. `useLayoutEffect` warns on the server, where there
 * is no layout to read in the first place.
 */
const useIsomorphicLayoutEffect =
  typeof document !== 'undefined' ? React.useLayoutEffect : React.useEffect;

/**
 * `scrollWidth` and `clientWidth` are whole pixels, so text that fills its box to within
 * a fraction of a pixel reports an overflow it does not have.
 */
const OVERFLOW_TOLERANCE = 1;

function isOverflowing(element: HTMLElement, axis: 'x' | 'y'): boolean {
  return axis === 'x'
    ? element.scrollWidth - element.clientWidth > OVERFLOW_TOLERANCE
    : element.scrollHeight - element.clientHeight > OVERFLOW_TOLERANCE;
}

/**
 * Splits the text into the part that may be ellipsed and the tail that stays pinned.
 * Counting code points rather than UTF-16 units keeps an emoji sitting on the boundary
 * from being cut into two halves of a surrogate pair.
 */
function splitAtEnd(text: string, endChars: number): [string, string] {
  const characters = Array.from(text);
  const kept = Math.min(Math.max(Math.floor(endChars), 0), characters.length);
  const cut = characters.length - kept;
  return [characters.slice(0, cut).join(''), characters.slice(cut).join('')];
}

interface TruncateContextValue {
  mode: TruncateMode;
  lines: number;
  endChars: number;
  expanded: boolean;
  /** Whether the text does not fit while collapsed. */
  overflowing: boolean;
  /** Whether text is hidden right now — the gate the tooltip and the toggle share. */
  truncated: boolean;
  fullText: string;
  hasTooltip: boolean;
  textId: string;
  setOverflowing: (overflowing: boolean) => void;
  setFullText: (text: string) => void;
  registerTooltip: () => () => void;
  toggle: () => void;
}

const TruncateContext = React.createContext<TruncateContextValue | null>(null);

function useTruncateContext(part: string): TruncateContextValue {
  const context = React.useContext(TruncateContext);
  if (!context) {
    throw new Error(`Truncate.${part} must be rendered inside Truncate.Root.`);
  }
  return context;
}

export interface TruncateRootProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /**
   * Where the text is cut. `end` trails off on one line, `middle` keeps both ends of the
   * value, and `clamp` shows a fixed number of lines.
   * @default 'end'
   */
  mode?: TruncateMode;
  /**
   * How many lines are shown before the text is clamped. `clamp` mode only.
   * @default 3
   */
  lines?: number;
  /**
   * How many characters are pinned to the end and never ellipsed. `middle` mode only.
   * @default 8
   */
  endChars?: number;
  /** Whether the clamped text is expanded. Use when controlled. */
  expanded?: boolean;
  /**
   * Whether the clamped text starts expanded when uncontrolled.
   * @default false
   */
  defaultExpanded?: boolean;
  /** Called when `Truncate.Toggle` expands or collapses the text. */
  onExpandedChange?: (expanded: boolean) => void;
}

const Root = React.forwardRef<HTMLSpanElement, TruncateRootProps>(function Root(
  {
    children,
    className,
    mode = 'end',
    lines = 3,
    endChars = 8,
    expanded: expandedProp,
    defaultExpanded = false,
    onExpandedChange,
    ...rest
  },
  ref,
) {
  const [uncontrolledExpanded, setUncontrolledExpanded] = React.useState(defaultExpanded);
  const [overflowing, setOverflowing] = React.useState(false);
  const [fullText, setFullText] = React.useState('');
  const [tooltipCount, setTooltipCount] = React.useState(0);
  const textId = React.useId();

  // Only `clamp` hides whole lines, so it is the only mode with something to expand into.
  const expanded = mode === 'clamp' && (expandedProp ?? uncontrolledExpanded);
  const truncated = overflowing && !expanded;
  const hasTooltip = tooltipCount > 0;

  // A trigger with nothing behind it must not become a focus stop, so the text only turns
  // into one once a `Truncate.Tooltip` is actually mounted to reveal.
  const registerTooltip = React.useCallback(() => {
    setTooltipCount((count) => count + 1);
    return () => setTooltipCount((count) => count - 1);
  }, []);

  function toggle() {
    const next = !expanded;
    if (expandedProp === undefined) {
      setUncontrolledExpanded(next);
    }
    onExpandedChange?.(next);
  }

  const context: TruncateContextValue = {
    mode,
    lines,
    endChars,
    expanded,
    overflowing,
    truncated,
    fullText,
    hasTooltip,
    textId,
    setOverflowing,
    setFullText,
    registerTooltip,
    toggle,
  };

  return (
    <TruncateContext.Provider value={context}>
      {/* The whole point of the component: the tooltip is switched off unless the text is
          being clipped right now, so a value that fits never grows a hover target. */}
      <BaseTooltip.Root disableHoverablePopup disabled={!truncated || !hasTooltip}>
        <span
          ref={ref}
          className={cx(styles.Truncate, className)}
          data-mode={mode}
          data-truncated={truncated || undefined}
          data-expanded={expanded || undefined}
          {...rest}
        >
          {children}
        </span>
      </BaseTooltip.Root>
    </TruncateContext.Provider>
  );
});
Root.displayName = 'Truncate.Root';

export interface TruncateTextProps {
  /** The text to shorten. Truncation is a string operation, so pass the value unwrapped. */
  children: string;
  className?: string;
  style?: React.CSSProperties;
}

const Text = React.forwardRef<HTMLSpanElement, TruncateTextProps>(function Text(
  { children, className, style, ...rest },
  ref,
) {
  const {
    mode,
    lines,
    endChars,
    expanded,
    truncated,
    hasTooltip,
    textId,
    setOverflowing,
    setFullText,
  } = useTruncateContext('Text');

  const textRef = React.useRef<HTMLSpanElement | null>(null);
  const startRef = React.useRef<HTMLSpanElement | null>(null);

  // `Truncate.Tooltip` is a sibling, so the string it shows has to travel up through Root.
  React.useEffect(() => {
    setFullText(children);
  }, [children, setFullText]);

  const axis = mode === 'clamp' ? 'y' : 'x';

  useIsomorphicLayoutEffect(() => {
    if (expanded) {
      // Nothing is clipped while expanded, so measuring now would report "it fits" and
      // take the toggle away with it. The last collapsed reading is the one that counts.
      return undefined;
    }
    // `middle` puts the ellipsis on the leading segment, so that is the box that overflows.
    const element = mode === 'middle' ? startRef.current : textRef.current;
    if (!element) {
      return undefined;
    }

    let cancelled = false;
    const measure = () => {
      if (!cancelled) {
        setOverflowing(isOverflowing(element, axis));
      }
    };

    measure();
    // A webfont swapping in changes every width, and the first reading above ran against
    // the fallback face.
    void document.fonts?.ready.then(measure);

    if (typeof ResizeObserver === 'undefined') {
      return () => {
        cancelled = true;
      };
    }
    // Only the element's own box is worth watching: it is the one the ellipsis depends on,
    // and it changes whenever the container around it does.
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
    // `children`, `endChars` and `lines` all change what fits without changing the box.
  }, [axis, children, endChars, expanded, lines, mode, setOverflowing]);

  const [start, end] = mode === 'middle' ? splitAtEnd(children, endChars) : ['', ''];
  const clampVariables =
    mode === 'clamp' ? ({ '--truncate-lines': lines } as React.CSSProperties) : undefined;

  const setRefs = React.useCallback(
    (node: HTMLSpanElement | null) => {
      textRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref],
  );

  return (
    <BaseTooltip.Trigger
      ref={setRefs}
      render={<span />}
      id={textId}
      className={cx(styles['Truncate-Text'], styles[`Truncate-Text_mode_${mode}`], className)}
      // Reaching the full text by keyboard only makes sense while some of it is hidden.
      tabIndex={truncated && hasTooltip ? 0 : undefined}
      data-mode={mode}
      data-truncated={truncated || undefined}
      data-expanded={expanded || undefined}
      style={{ ...clampVariables, ...style }}
      {...rest}
    >
      {mode === 'middle' ? (
        <>
          {/* Both halves are in the DOM, so the text a screen reader announces and the
              text a selection copies are the whole value, ellipsis or not. */}
          <span ref={startRef} className={styles['Truncate-Start']}>
            {start}
          </span>
          <span className={styles['Truncate-End']}>{end}</span>
        </>
      ) : (
        children
      )}
    </BaseTooltip.Trigger>
  );
});
Text.displayName = 'Truncate.Text';

export interface TruncateTooltipProps {
  /**
   * What the tooltip shows.
   * @default the full text
   */
  children?: React.ReactNode;
  className?: string;
  /**
   * Which side of the text the tooltip is placed on.
   * @default 'top'
   */
  side?: TooltipSide;
  /**
   * The gap between the text and the tooltip, in pixels.
   * @default 8
   */
  sideOffset?: number;
}

const TooltipPart = React.forwardRef<HTMLDivElement, TruncateTooltipProps>(function TooltipPart(
  { children, className, side = 'top', sideOffset = 8, ...rest },
  ref,
) {
  const { fullText, registerTooltip } = useTruncateContext('Tooltip');

  // Registered in a layout effect so the text gains its tab stop in the same commit that
  // first measures it, rather than one paint later.
  useIsomorphicLayoutEffect(registerTooltip, [registerTooltip]);

  return (
    <Tooltip.Content
      ref={ref}
      side={side}
      sideOffset={sideOffset}
      className={cx(styles['Truncate-Tooltip'], className)}
      {...rest}
    >
      {children ?? fullText}
    </Tooltip.Content>
  );
});
TooltipPart.displayName = 'Truncate.Tooltip';

export interface TruncateToggleProps {
  /**
   * Renders the label.
   * @default (expanded) => (expanded ? 'Show less' : 'Show more')
   */
  children?: (expanded: boolean) => React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const Toggle = React.forwardRef<HTMLButtonElement, TruncateToggleProps>(function Toggle(
  { children, className, ...rest },
  ref,
) {
  const { mode, expanded, overflowing, textId, toggle } = useTruncateContext('Toggle');

  // Only a clamp holds lines back, and only an overflowing one has anything to reveal.
  if (mode !== 'clamp' || !overflowing) {
    return null;
  }

  return (
    <button
      ref={ref}
      type="button"
      className={cx(styles['Truncate-Toggle'], className)}
      aria-expanded={expanded}
      aria-controls={textId}
      onClick={toggle}
      {...rest}
    >
      {children ? children(expanded) : expanded ? 'Show less' : 'Show more'}
    </button>
  );
});
Toggle.displayName = 'Truncate.Toggle';

export const Truncate = {
  Root,
  Text,
  Tooltip: TooltipPart,
  Toggle,
};
