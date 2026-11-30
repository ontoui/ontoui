import { useState, type FC } from 'react';
import { DatePicker } from '@ontoui/react';
import { Demo } from './Demo';

/**
 * A day relative to today, as `YYYY-MM-DD`, so the examples that limit the range stay current
 * however long after they were written the page is read.
 */
function daysFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function isWeekend(date: string): boolean {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
}

const field = { width: '220px' };

export const GeneralDemo: FC = () => (
  <Demo>
    <div style={field}>
      <DatePicker.Root>
        <DatePicker.Label>Due date</DatePicker.Label>
        <DatePicker.Trigger placeholder="Pick a date" />
        <DatePicker.Popup />
      </DatePicker.Root>
    </div>
  </Demo>
);

export const ControlledDemo: FC = () => {
  const [date, setDate] = useState<string | null>(null);

  return (
    <Demo column gap={8}>
      <div style={field}>
        <DatePicker.Root value={date} onValueChange={setDate}>
          <DatePicker.Label>Start date</DatePicker.Label>
          <DatePicker.Trigger placeholder="Pick a date" />
          <DatePicker.Popup />
        </DatePicker.Root>
      </div>
      <code>{JSON.stringify(date)}</code>
    </Demo>
  );
};

export const RangeDemo: FC = () => (
  <Demo>
    <div style={field}>
      <DatePicker.Root min={daysFromToday(1)} max={daysFromToday(30)}>
        <DatePicker.Label>Delivery date</DatePicker.Label>
        <DatePicker.Trigger placeholder="In the next 30 days" />
        <DatePicker.Popup />
      </DatePicker.Root>
    </div>
  </Demo>
);

export const UnavailableDemo: FC = () => (
  <Demo>
    <div style={field}>
      <DatePicker.Root min={daysFromToday(0)} isDateUnavailable={isWeekend}>
        <DatePicker.Label>Appointment</DatePicker.Label>
        <DatePicker.Trigger placeholder="Weekdays only" />
        <DatePicker.Popup />
      </DatePicker.Root>
    </div>
  </Demo>
);

export const LocaleDemo: FC = () => (
  <Demo>
    <div style={field}>
      <DatePicker.Root locale="de-DE" defaultValue="2026-11-30" format={{ dateStyle: 'long' }}>
        <DatePicker.Label>Liefertermin</DatePicker.Label>
        <DatePicker.Trigger placeholder="Datum wählen" />
        <DatePicker.Popup
          aria-label="Datum wählen"
          previousMonthLabel="Vorheriger Monat"
          nextMonthLabel="Nächster Monat"
        />
      </DatePicker.Root>
    </div>
  </Demo>
);

export const DisabledDemo: FC = () => (
  <Demo>
    <div style={field}>
      <DatePicker.Root disabled>
        <DatePicker.Label>Due date</DatePicker.Label>
        <DatePicker.Trigger placeholder="Pick a date" />
        <DatePicker.Popup />
      </DatePicker.Root>
    </div>
  </Demo>
);
