/**
 * Calendar-date arithmetic on ISO `YYYY-MM-DD` strings.
 *
 * A date picker deals in days on a calendar, which have no time of day and no time zone. A
 * `Date` has both, and a midnight one slips into the day before as soon as it is read in a zone
 * west of the one it was made in. So the picker's values stay strings, and the arithmetic here
 * goes through `Date` only in UTC, where every day is exactly 24 hours long and nothing shifts.
 *
 * The strings also sort the way the days do, so `<` and `>` between two of them compare dates.
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A UTC midnight for the given parts. `Date.UTC` reads years 0–99 as 1900–1999, so the year is
 * set again afterwards to keep the first century what it says it is.
 */
function utcDate(year: number, monthIndex: number, day: number): Date {
  const date = new Date(Date.UTC(year, monthIndex, day));
  date.setUTCFullYear(year, monthIndex, day);
  return date;
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

/**
 * The UTC midnight a `YYYY-MM-DD` string names, or `null` for anything else — a different
 * format, or a day the month does not have, such as `2026-02-30`.
 */
export function parseIsoDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = utcDate(year, month - 1, day);
  // Out-of-range parts roll over (`02-30` becomes `03-02`), so a date that does not read back as
  // what was written was never a real one.
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : null;
}

/** Whether `value` is a real day written as `YYYY-MM-DD`. */
export function isIsoDate(value: string | null | undefined): value is string {
  return parseIsoDate(value) !== null;
}

/** The `YYYY-MM-DD` string for a UTC midnight. */
export function toIsoDate(date: Date): string {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1, 2)}-${pad(date.getUTCDate(), 2)}`;
}

/**
 * Today on the user's own calendar. This is the one place a local time is read: "today" is the
 * day it is where the user is, not the day it is in UTC.
 */
export function todayIsoDate(): string {
  const now = new Date();
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1, 2)}-${pad(now.getDate(), 2)}`;
}

/** Only ever called with dates that have already been checked, so a bad one is a bug here. */
function mustParse(value: string): Date {
  const date = parseIsoDate(value);
  if (!date) {
    throw new Error(`Expected a YYYY-MM-DD date, received "${value}".`);
  }
  return date;
}

export function addDays(value: string, days: number): string {
  return toIsoDate(new Date(mustParse(value).getTime() + days * DAY_MS));
}

function daysInMonth(year: number, monthIndex: number): number {
  return utcDate(year, monthIndex + 1, 0).getUTCDate();
}

/**
 * Moves by whole months, keeping the day of the month where the target month has it and
 * settling on its last day where it does not — a month on from 31 January is 28 or 29 February,
 * not 3 March.
 */
export function addMonths(value: string, months: number): string {
  const date = mustParse(value);
  const total = date.getUTCFullYear() * 12 + date.getUTCMonth() + months;
  const year = Math.floor(total / 12);
  const monthIndex = total - year * 12;
  const day = Math.min(date.getUTCDate(), daysInMonth(year, monthIndex));
  return toIsoDate(utcDate(year, monthIndex, day));
}

/** The first day of the month `value` falls in. */
export function startOfMonth(value: string): string {
  return `${value.slice(0, 7)}-01`;
}

/** The last day of the month `value` falls in. */
export function endOfMonth(value: string): string {
  const date = mustParse(value);
  const last = daysInMonth(date.getUTCFullYear(), date.getUTCMonth());
  return `${value.slice(0, 7)}-${pad(last, 2)}`;
}

/** The day of the week, `0` for Sunday through `6` for Saturday. */
export function dayOfWeek(value: string): number {
  return mustParse(value).getUTCDay();
}

/** Whether two dates fall in the same month of the same year. */
export function isSameMonth(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

/** The first day of the week `value` falls in, for a week that starts on `weekStartsOn`. */
export function startOfWeek(value: string, weekStartsOn: number): string {
  return addDays(value, -((dayOfWeek(value) - weekStartsOn + 7) % 7));
}

/**
 * Six weeks of days covering the month `value` falls in, starting on `weekStartsOn`. Always six,
 * whatever the month, so the calendar keeps its height as it pages from one month to the next.
 */
export function getMonthGrid(value: string, weekStartsOn: number): string[][] {
  const first = startOfWeek(startOfMonth(value), weekStartsOn);
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(first, week * 7 + day)),
  );
}

/** `value` held inside `min` and `max`, either of which may be absent. */
export function clampDate(value: string, min?: string | null, max?: string | null): string {
  if (min && value < min) return min;
  if (max && value > max) return max;
  return value;
}

interface WeekInfo {
  /** `1` for Monday through `7` for Sunday. */
  firstDay: number;
}

/**
 * The day a week starts on where `locale` is spoken — `1` (Monday) in most of Europe, `0`
 * (Sunday) in the United States. Browsers expose this as `getWeekInfo()`, older engines as a
 * `weekInfo` getter, and some not at all; those fall back to Sunday.
 */
export function getWeekStart(locale: string): number {
  try {
    const info = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => WeekInfo;
      weekInfo?: WeekInfo;
    };
    const firstDay = (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay;
    return typeof firstDay === 'number' ? firstDay % 7 : 0;
  } catch {
    return 0;
  }
}
