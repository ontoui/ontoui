import {
  addDays,
  addMonths,
  clampDate,
  endOfMonth,
  getMonthGrid,
  getWeekStart,
  isIsoDate,
  parseIsoDate,
  startOfWeek,
  toIsoDate,
  todayIsoDate,
} from './dates';

describe('dates', () => {
  describe('parseIsoDate', () => {
    it('reads a YYYY-MM-DD string as a UTC midnight', () => {
      expect(parseIsoDate('2026-11-30')?.toISOString()).toBe('2026-11-30T00:00:00.000Z');
    });

    it('turns down days a month does not have', () => {
      expect(parseIsoDate('2026-02-29')).toBeNull();
      expect(parseIsoDate('2026-13-01')).toBeNull();
      expect(parseIsoDate('2026-04-31')).toBeNull();
    });

    it('accepts 29 February in a leap year', () => {
      expect(isIsoDate('2028-02-29')).toBe(true);
    });

    it('turns down other formats', () => {
      expect(parseIsoDate('11/30/2026')).toBeNull();
      expect(parseIsoDate('2026-11-30T00:00:00Z')).toBeNull();
      expect(parseIsoDate('2026-1-5')).toBeNull();
      expect(parseIsoDate('')).toBeNull();
      expect(parseIsoDate(null)).toBeNull();
    });

    it('keeps years of the first century as written', () => {
      expect(toIsoDate(parseIsoDate('0042-03-01')!)).toBe('0042-03-01');
    });
  });

  it('adds and subtracts days across month and year ends', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('is not thrown by a daylight-saving change', () => {
    // 29 March 2026 is 23 hours long in most of Europe; in UTC every day is 24.
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29');
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
  });

  it('adds months, settling on the last day where the target month is shorter', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
    expect(addMonths('2026-11-15', 2)).toBe('2027-01-15');
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-15');
    expect(addMonths('2026-05-10', -12)).toBe('2025-05-10');
  });

  it('finds the last day of a month', () => {
    expect(endOfMonth('2026-02-10')).toBe('2026-02-28');
    expect(endOfMonth('2028-02-10')).toBe('2028-02-29');
    expect(endOfMonth('2026-11-01')).toBe('2026-11-30');
  });

  it('finds the start of the week for any first day', () => {
    // 30 November 2026 is a Monday.
    expect(startOfWeek('2026-11-30', 1)).toBe('2026-11-30');
    expect(startOfWeek('2026-11-30', 0)).toBe('2026-11-29');
    expect(startOfWeek('2026-11-30', 6)).toBe('2026-11-28');
  });

  it('lays out six full weeks around the month', () => {
    const grid = getMonthGrid('2026-11-15', 0);
    expect(grid).toHaveLength(6);
    expect(grid.every((week) => week.length === 7)).toBe(true);
    // 1 November 2026 is a Sunday, so a Sunday-first grid opens on it.
    expect(grid[0]![0]).toBe('2026-11-01');
    expect(grid[5]![6]).toBe('2026-12-12');
  });

  it('starts the grid in the month before when the 1st is mid-week', () => {
    const grid = getMonthGrid('2026-11-15', 1);
    expect(grid[0]![0]).toBe('2026-10-26');
  });

  it('clamps into an optional range', () => {
    expect(clampDate('2026-01-01', '2026-02-01', null)).toBe('2026-02-01');
    expect(clampDate('2026-12-31', null, '2026-06-30')).toBe('2026-06-30');
    expect(clampDate('2026-05-05', '2026-01-01', '2026-12-31')).toBe('2026-05-05');
    expect(clampDate('2026-05-05')).toBe('2026-05-05');
  });

  it('reads today off the local calendar', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // Late in the evening, local time: in UTC it may already be tomorrow, which must not leak in.
    vi.setSystemTime(new Date(2026, 10, 30, 23, 30));
    expect(todayIsoDate()).toBe('2026-11-30');
    vi.useRealTimers();
  });

  it('knows the week start of a locale', () => {
    expect(getWeekStart('en-US')).toBe(0);
    expect(getWeekStart('de-DE')).toBe(1);
  });

  it('falls back to Sunday for a locale it cannot read', () => {
    expect(getWeekStart('not a locale')).toBe(0);
  });
});
