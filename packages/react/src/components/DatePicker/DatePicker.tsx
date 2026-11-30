import * as React from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import styles from './DatePicker.module.css';
import {
  addDays,
  addMonths,
  clampDate,
  endOfMonth,
  getMonthGrid,
  getWeekStart,
  isIsoDate,
  isSameMonth,
  parseIsoDate,
  startOfMonth,
  startOfWeek,
  todayIsoDate,
} from './dates';

export type DatePickerSide = 'top' | 'right' | 'bottom' | 'left';
export type DatePickerAlign = 'start' | 'center' | 'end';
/** A day of the week, `0` for Sunday through `6` for Saturday — the numbering `Date` uses. */
export type DatePickerWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const DEFAULT_FORMAT: Intl.DateTimeFormatOptions = { dateStyle: 'medium' };

/**
 * Every date is formatted in UTC, because every date is parsed into a UTC midnight: read in any
 * other zone, a midnight west of Greenwich is still the day before.
 */
function dateFormatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
}

function formatDate(formatter: Intl.DateTimeFormat, value: string): string {
  return formatter.format(parseIsoDate(value) ?? undefined);
}

function cx(...classNames: Array<string | false | null | undefined>): string {
  return classNames.filter(Boolean).join(' ');
}

function assignRef<T>(ref: React.Ref<T> | undefined, node: T | null): void {
  if (typeof ref === 'function') {
    ref(node);
  } else if (ref) {
    (ref as React.MutableRefObject<T | null>).current = node;
  }
}

interface DatePickerContextValue {
  /** The selected date, or `null` — never a string that is not a real `YYYY-MM-DD` day. */
  value: string | null;
  /** Commits a date the user picked and closes the popup. */
  select: (date: string) => void;
  open: boolean;
  min: string | null;
  max: string | null;
  isDateUnavailable?: (date: string) => boolean;
  /** The resolved locale, never `undefined`, so every part formats in the same one. */
  locale: string;
  weekStartsOn: number;
  /** Formats the trigger's date. */
  valueFormatter: Intl.DateTimeFormat;
  disabled: boolean;
  required: boolean;
  name?: string;
  labelId: string;
  triggerId: string;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const DatePickerContext = React.createContext<DatePickerContextValue | null>(null);

function useDatePickerContext(part: string): DatePickerContextValue {
  const context = React.useContext(DatePickerContext);
  if (!context) {
    throw new Error(`<${part}> must be placed inside <DatePicker.Root>.`);
  }
  return context;
}

export interface DatePickerRootProps {
  children?: React.ReactNode;
  /**
   * The selected date, as a `YYYY-MM-DD` string, for a picker whose state you hold. `null` is no
   * date. A string that is not a real day in that form — `"11/30/2026"`, `"2026-02-30"` — is
   * treated as no date.
   */
  value?: string | null;
  /** The date selected at first, as a `YYYY-MM-DD` string, for a picker that keeps its own state. */
  defaultValue?: string | null;
  /** Called with the new date, as a `YYYY-MM-DD` string, when the user picks one. */
  onValueChange?: (value: string | null) => void;
  /**
   * The earliest date that can be picked, as `YYYY-MM-DD`. Days before it are disabled, and the
   * calendar does not page back past its month.
   */
  min?: string;
  /**
   * The latest date that can be picked, as `YYYY-MM-DD`. Days after it are disabled, and the
   * calendar does not page on past its month.
   */
  max?: string;
  /**
   * Marks single days inside `min`–`max` that cannot be picked, such as weekends or booked days.
   * Called with each day shown, as `YYYY-MM-DD`. Those days are struck through and can still be
   * reached with the arrow keys, so moving across them is never a dead end.
   */
  isDateUnavailable?: (date: string) => boolean;
  /** Submits the date with a form under this name, as `YYYY-MM-DD`, or empty when there is none. */
  name?: string;
  /** Stops a form from submitting while no date is selected. */
  required?: boolean;
  disabled?: boolean;
  /**
   * The BCP 47 locale for the month names, weekday names and the date on the trigger. Defaults to
   * the user's own. Set it when the page is rendered on a server, so the trigger's text does not
   * change on hydration.
   */
  locale?: string;
  /**
   * The day the calendar's weeks start on, `0` for Sunday through `6` for Saturday. Defaults to
   * the one usual for `locale`, falling back to Sunday where the browser cannot say.
   */
  weekStartsOn?: DatePickerWeekday;
  /**
   * How the trigger writes the selected date, as `Intl.DateTimeFormat` options.
   *
   * @default { dateStyle: 'medium' }
   */
  format?: Intl.DateTimeFormatOptions;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const Root = function Root({
  children,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min: minProp,
  max: maxProp,
  isDateUnavailable,
  name,
  required = false,
  disabled = false,
  locale: localeProp,
  weekStartsOn: weekStartsOnProp,
  format = DEFAULT_FORMAT,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
}: DatePickerRootProps) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const rawValue = valueProp !== undefined ? valueProp : uncontrolledValue;
  const value = isIsoDate(rawValue) ? rawValue : null;

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;

  const min = isIsoDate(minProp) ? minProp : null;
  const max = isIsoDate(maxProp) ? maxProp : null;

  // Resolved once here so that every part formats in the same locale, and so the week start is
  // looked up for an actual locale rather than for "whatever the default is".
  const locale = React.useMemo(
    () => new Intl.DateTimeFormat(localeProp).resolvedOptions().locale,
    [localeProp],
  );
  const localeWeekStart = React.useMemo(() => getWeekStart(locale), [locale]);
  const weekStartsOn = weekStartsOnProp ?? localeWeekStart;
  const valueFormatter = React.useMemo(() => dateFormatter(locale, format), [locale, format]);

  const labelId = React.useId();
  const triggerId = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  const select = React.useCallback(
    (date: string) => {
      if (valueProp === undefined) {
        setUncontrolledValue(date);
      }
      if (date !== value) {
        onValueChange?.(date);
      }
      setOpen(false);
    },
    [valueProp, value, onValueChange, setOpen],
  );

  const context = React.useMemo<DatePickerContextValue>(
    () => ({
      value,
      select,
      open,
      min,
      max,
      isDateUnavailable,
      locale,
      weekStartsOn,
      valueFormatter,
      disabled,
      required,
      name,
      labelId,
      triggerId,
      triggerRef,
    }),
    [
      value,
      select,
      open,
      min,
      max,
      isDateUnavailable,
      locale,
      weekStartsOn,
      valueFormatter,
      disabled,
      required,
      name,
      labelId,
      triggerId,
    ],
  );

  return (
    <DatePickerContext.Provider value={context}>
      {/* Focus is held inside the calendar while it is open, the way a dialog holds it, but the
          page keeps scrolling: the popup is anchored to the trigger and follows it. */}
      <BasePopover.Root open={open} onOpenChange={(next) => setOpen(next)} modal="trap-focus">
        {children}
      </BasePopover.Root>
    </DatePickerContext.Provider>
  );
};
Root.displayName = 'DatePicker.Root';

export interface DatePickerLabelProps {
  children?: React.ReactNode;
  className?: string;
}

const Label = React.forwardRef<HTMLDivElement, DatePickerLabelProps>(function Label(
  { children, className, ...rest },
  ref,
) {
  const context = useDatePickerContext('DatePicker.Label');

  return (
    <div
      ref={ref}
      id={context.labelId}
      className={cx(styles['DatePicker-Label'], className)}
      data-disabled={context.disabled ? '' : undefined}
      // A `<label>` would click the trigger and open the calendar; this only focuses it, as the
      // label of a select does.
      onClick={() => context.triggerRef.current?.focus()}
      {...rest}
    >
      {children}
    </div>
  );
});
Label.displayName = 'DatePicker.Label';

export interface DatePickerTriggerProps {
  className?: string;
  /** Shown while no date is selected. */
  placeholder?: string;
  /**
   * Names the trigger after an element elsewhere on the page, such as a column header, in place of
   * `DatePicker.Label`. The selected date is read out after it either way.
   */
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}

function CalendarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect
        x="1.75"
        y="2.75"
        width="10.5"
        height="9.5"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M1.75 5.75h10.5M4.75 1.25v2.5M9.25 1.25v2.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

const noop = () => {};

const Trigger = React.forwardRef<HTMLButtonElement, DatePickerTriggerProps>(function Trigger(
  { className, placeholder, 'aria-labelledby': ariaLabelledBy, ...rest },
  ref,
) {
  const context = useDatePickerContext('DatePicker.Trigger');
  const valueId = React.useId();
  // The root keeps the trigger too, so the label can focus it.
  const { triggerRef } = context;
  const setRefs = React.useCallback(
    (node: HTMLButtonElement | null) => {
      assignRef(ref, node);
      assignRef(triggerRef, node);
    },
    [ref, triggerRef],
  );
  const text = context.value ? formatDate(context.valueFormatter, context.value) : null;

  return (
    <>
      <BasePopover.Trigger
        ref={setRefs}
        id={context.triggerId}
        disabled={context.disabled}
        className={cx(styles['DatePicker-Trigger'], className)}
        // The label names the field and the value span says what is in it, so a screen reader
        // hears "Due date, Nov 30, 2026" rather than either half alone.
        aria-labelledby={`${ariaLabelledBy ?? context.labelId} ${valueId}`}
        data-disabled={context.disabled ? '' : undefined}
        {...rest}
      >
        <span
          id={valueId}
          className={styles['DatePicker-Value']}
          data-placeholder={text === null ? '' : undefined}
        >
          {text ?? placeholder}
        </span>
        <span className={styles['DatePicker-Icon']}>
          <CalendarIcon />
        </span>
      </BasePopover.Trigger>
      {/* A button cannot take part in a form, so the value travels in an input beside it — not a
          hidden one, which constraint validation skips, so `required` can stop a submit. It is
          out of sight and out of the tab order, and hands focus to the trigger if the browser
          sends it there to report a missing value. */}
      {(context.name !== undefined || context.required) && (
        <input
          className={styles['DatePicker-Input']}
          type="text"
          tabIndex={-1}
          aria-hidden="true"
          name={context.name}
          value={context.value ?? ''}
          required={context.required}
          disabled={context.disabled}
          onChange={noop}
          onFocus={() => context.triggerRef.current?.focus()}
        />
      )}
    </>
  );
});
Trigger.displayName = 'DatePicker.Trigger';

export interface DatePickerPopupProps {
  className?: string;
  /** @default 'bottom' */
  side?: DatePickerSide;
  /** @default 'start' */
  align?: DatePickerAlign;
  /** @default 4 */
  sideOffset?: number;
  /**
   * The name a screen reader announces for the calendar when it opens.
   *
   * @default 'Choose a date'
   */
  'aria-label'?: string;
  /**
   * The accessible name of the button that pages back a month.
   *
   * @default 'Previous month'
   */
  previousMonthLabel?: string;
  /**
   * The accessible name of the button that pages on a month.
   *
   * @default 'Next month'
   */
  nextMonthLabel?: string;
}

function ChevronIcon({ direction }: { direction: 'previous' | 'next' }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d={direction === 'previous' ? 'M7.5 2.5L4 6l3.5 3.5' : 'M4.5 2.5L8 6 4.5 9.5'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface CalendarProps {
  /** Takes the day that holds the roving tab stop, for the popup to focus when it opens. */
  focusRef: React.RefObject<HTMLButtonElement | null>;
  previousMonthLabel: string;
  nextMonthLabel: string;
}

/**
 * The month grid. It follows the APG date picker dialog: one day is the tab stop, the arrow
 * keys move it a day or a week, Home and End to the ends of the week, Page Up and Page Down a
 * month (a year with Shift), and Enter or Space picks it. Moving past either end of the month
 * turns the page.
 */
function Calendar({ focusRef, previousMonthLabel, nextMonthLabel }: CalendarProps) {
  const { value, select, open, min, max, isDateUnavailable, locale, weekStartsOn } =
    useDatePickerContext('DatePicker.Popup');

  // Read when the calendar opens: one left open across midnight keeps the day it opened on.
  const [today, setToday] = React.useState(todayIsoDate);
  const initialFocus = () => clampDate(value ?? todayIsoDate(), min, max);
  const [focused, setFocused] = React.useState(initialFocus);

  // Reopened while it was still animating shut, the popup is the same instance, so it starts
  // again from the selected date here rather than from wherever it was left.
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setToday(todayIsoDate());
      setFocused(initialFocus());
    }
  }

  const headingId = React.useId();

  // Set by the keyboard only. The month buttons turn the page too, but focus stays on them.
  const moveFocusRef = React.useRef(false);
  React.useEffect(() => {
    if (moveFocusRef.current) {
      moveFocusRef.current = false;
      focusRef.current?.focus();
    }
  }, [focused, focusRef]);

  const formatters = React.useMemo(
    () => ({
      heading: dateFormatter(locale, { month: 'long', year: 'numeric' }),
      weekdayShort: dateFormatter(locale, { weekday: 'short' }),
      weekdayLong: dateFormatter(locale, { weekday: 'long' }),
      day: dateFormatter(locale, { day: 'numeric' }),
      full: dateFormatter(locale, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    }),
    [locale],
  );

  const weeks = getMonthGrid(focused, weekStartsOn);

  const isOutOfRange = (date: string) =>
    (min !== null && date < min) || (max !== null && date > max);

  // Paging back is pointless once the month before holds nothing on or after `min`.
  const previousDisabled = min !== null && startOfMonth(focused) <= min;
  const nextDisabled = max !== null && endOfMonth(focused) >= max;

  const moveFocus = (date: string) => {
    const next = clampDate(date, min, max);
    if (next !== focused) {
      moveFocusRef.current = true;
      setFocused(next);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    // Left and right follow the reading direction, so in a right-to-left page the day after is
    // the one on the left.
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const weekStart = startOfWeek(focused, weekStartsOn);
    let next: string;
    switch (event.key) {
      case 'ArrowLeft':
        next = addDays(focused, rtl ? 1 : -1);
        break;
      case 'ArrowRight':
        next = addDays(focused, rtl ? -1 : 1);
        break;
      case 'ArrowUp':
        next = addDays(focused, -7);
        break;
      case 'ArrowDown':
        next = addDays(focused, 7);
        break;
      case 'Home':
        next = weekStart;
        break;
      case 'End':
        next = addDays(weekStart, 6);
        break;
      case 'PageUp':
        next = addMonths(focused, event.shiftKey ? -12 : -1);
        break;
      case 'PageDown':
        next = addMonths(focused, event.shiftKey ? 12 : 1);
        break;
      default:
        return;
    }
    event.preventDefault();
    moveFocus(next);
  };

  const turnPage = (months: number) => setFocused(clampDate(addMonths(focused, months), min, max));

  return (
    <>
      <div className={styles['DatePicker-Header']}>
        {/* Announced as the page turns, so a screen reader user paging with the keyboard hears
            which month they are in. */}
        <div id={headingId} className={styles['DatePicker-Heading']} aria-live="polite">
          {formatDate(formatters.heading, focused)}
        </div>
        {/* `aria-disabled` rather than `disabled`: a button that disables itself under the
            pointer or the keyboard would drop focus out of the popup. */}
        <button
          type="button"
          className={styles['DatePicker-NavButton']}
          aria-label={previousMonthLabel}
          aria-disabled={previousDisabled || undefined}
          data-disabled={previousDisabled ? '' : undefined}
          onClick={() => !previousDisabled && turnPage(-1)}
        >
          <ChevronIcon direction="previous" />
        </button>
        <button
          type="button"
          className={styles['DatePicker-NavButton']}
          aria-label={nextMonthLabel}
          aria-disabled={nextDisabled || undefined}
          data-disabled={nextDisabled ? '' : undefined}
          onClick={() => !nextDisabled && turnPage(1)}
        >
          <ChevronIcon direction="next" />
        </button>
      </div>
      <table role="grid" aria-labelledby={headingId} className={styles['DatePicker-Grid']}>
        <thead>
          <tr>
            {weeks[0]!.map((date) => (
              <th
                key={date}
                scope="col"
                abbr={formatDate(formatters.weekdayLong, date)}
                className={styles['DatePicker-Weekday']}
              >
                {formatDate(formatters.weekdayShort, date)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((date) => {
                const isFocused = date === focused;
                const isSelected = date === value;
                const outOfRange = isOutOfRange(date);
                // Out of range is disabled outright: the arrow keys never land there anyway.
                // A day turned down by `isDateUnavailable` stays focusable, so the keys can
                // cross it.
                const unavailable = !outOfRange && Boolean(isDateUnavailable?.(date));
                const outsideMonth = !isSameMonth(date, focused);

                return (
                  <td
                    key={date}
                    role="gridcell"
                    aria-selected={isSelected}
                    aria-disabled={outOfRange || unavailable || undefined}
                    className={styles['DatePicker-Cell']}
                  >
                    <button
                      ref={isFocused ? focusRef : undefined}
                      type="button"
                      className={styles['DatePicker-Day']}
                      tabIndex={isFocused ? 0 : -1}
                      disabled={outOfRange}
                      aria-disabled={unavailable || undefined}
                      aria-label={formatDate(formatters.full, date)}
                      aria-current={date === today ? 'date' : undefined}
                      data-date={date}
                      data-selected={isSelected ? '' : undefined}
                      data-today={date === today ? '' : undefined}
                      data-outside-month={outsideMonth ? '' : undefined}
                      data-unavailable={unavailable ? '' : undefined}
                      data-disabled={outOfRange || unavailable ? '' : undefined}
                      onClick={() => {
                        if (!unavailable) {
                          select(date);
                        }
                      }}
                      onFocus={() => {
                        // A pointer can focus any day it presses. Only one in this month moves
                        // the tab stop: one in the next month would turn the page under the
                        // pointer between press and release, and the click would be lost.
                        if (!isFocused && !outsideMonth) {
                          setFocused(date);
                        }
                      }}
                      onKeyDown={handleKeyDown}
                    >
                      {formatDate(formatters.day, date)}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

const Popup = React.forwardRef<HTMLDivElement, DatePickerPopupProps>(function Popup(
  {
    className,
    side = 'bottom',
    align = 'start',
    sideOffset = 4,
    'aria-label': ariaLabel = 'Choose a date',
    previousMonthLabel = 'Previous month',
    nextMonthLabel = 'Next month',
    ...rest
  },
  ref,
) {
  const focusRef = React.useRef<HTMLButtonElement>(null);

  return (
    <BasePopover.Portal>
      <BasePopover.Positioner
        className={styles['DatePicker-Positioner']}
        side={side}
        align={align}
        sideOffset={sideOffset}
      >
        <BasePopover.Popup
          ref={ref}
          className={cx(styles['DatePicker-Popup'], className)}
          aria-label={ariaLabel}
          // Opening lands on the selected day, or today, rather than on the first button.
          initialFocus={focusRef}
          {...rest}
        >
          <Calendar
            focusRef={focusRef}
            previousMonthLabel={previousMonthLabel}
            nextMonthLabel={nextMonthLabel}
          />
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
});
Popup.displayName = 'DatePicker.Popup';

export const DatePicker = {
  Root,
  Label,
  Trigger,
  Popup,
};
