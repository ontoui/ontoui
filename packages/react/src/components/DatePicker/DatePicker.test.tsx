import * as React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DatePicker, type DatePickerRootProps } from './DatePicker';

function BasicDatePicker(props: DatePickerRootProps) {
  return (
    <DatePicker.Root locale="en-US" {...props}>
      <DatePicker.Label>Due date</DatePicker.Label>
      <DatePicker.Trigger placeholder="Pick a date" />
      <DatePicker.Popup />
    </DatePicker.Root>
  );
}

const trigger = () => screen.getByRole('button', { name: /^Due date/ });
const day = (name: string) => screen.getByRole('button', { name });

/** The day button for a `YYYY-MM-DD` date, found by the date it carries rather than its name. */
/** The grid cell holding the day with the given accessible name. */
function cellOf(name: string) {
  const cell = screen
    .getAllByRole('gridcell')
    .find((candidate) => within(candidate).queryByRole('button', { name }));
  if (!cell) {
    throw new Error(`No cell holds the day "${name}".`);
  }
  return cell;
}

function dayOn(date: string) {
  const button = screen
    .getAllByRole('button')
    .find((candidate) => candidate.getAttribute('data-date') === date);
  if (!button) {
    throw new Error(`No day is shown for ${date}.`);
  }
  return button;
}
const heading = () => screen.getByRole('grid').getAttribute('aria-labelledby');

async function open() {
  await userEvent.click(trigger());
  return screen.findByRole('grid');
}

function monthHeading() {
  return document.getElementById(heading()!)!.textContent;
}

async function waitForClosed() {
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
}

describe('DatePicker', () => {
  describe('trigger', () => {
    it('shows the placeholder while no date is selected', () => {
      render(<BasicDatePicker />);
      expect(trigger()).toHaveTextContent('Pick a date');
    });

    it('is named by the label and the value together', () => {
      render(<BasicDatePicker defaultValue="2026-11-30" />);
      expect(trigger()).toHaveAccessibleName('Due date Nov 30, 2026');
    });

    it('writes the date in the given format', () => {
      render(<BasicDatePicker defaultValue="2026-11-30" format={{ dateStyle: 'full' }} />);
      expect(trigger()).toHaveTextContent('Monday, November 30, 2026');
    });

    it('writes the date in the given locale', () => {
      render(<BasicDatePicker defaultValue="2026-11-30" locale="de-DE" />);
      expect(trigger()).toHaveTextContent('30.11.2026');
    });

    it('treats a value that is not a YYYY-MM-DD day as no date', () => {
      render(<BasicDatePicker value="11/30/2026" />);
      expect(trigger()).toHaveTextContent('Pick a date');
    });

    it('focuses the trigger when the label is clicked, without opening', async () => {
      render(<BasicDatePicker />);
      await userEvent.click(screen.getByText('Due date'));
      expect(trigger()).toHaveFocus();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('takes an outside label through aria-labelledby', () => {
      render(
        <>
          <span id="column">Start</span>
          <DatePicker.Root locale="en-US" defaultValue="2026-11-30">
            <DatePicker.Trigger aria-labelledby="column" />
            <DatePicker.Popup />
          </DatePicker.Root>
        </>,
      );
      expect(screen.getByRole('button')).toHaveAccessibleName('Start Nov 30, 2026');
    });

    it('applies a custom className', () => {
      render(
        <DatePicker.Root>
          <DatePicker.Trigger className="custom-trigger" />
          <DatePicker.Popup />
        </DatePicker.Root>,
      );
      expect(screen.getByRole('button')).toHaveClass('DatePicker-Trigger', 'custom-trigger');
    });

    it('does not open while disabled', async () => {
      render(<BasicDatePicker disabled />);
      expect(trigger()).toBeDisabled();
      await userEvent.click(trigger());
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  describe('popup', () => {
    it('renders nothing of the calendar while shut', () => {
      render(<BasicDatePicker />);
      expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    });

    it('opens a named dialog holding the month of the selected date', async () => {
      render(<BasicDatePicker defaultValue="2026-11-30" />);
      await open();
      expect(screen.getByRole('dialog', { name: 'Choose a date' })).toBeInTheDocument();
      expect(monthHeading()).toBe('November 2026');
    });

    it('focuses the selected day on opening', async () => {
      render(<BasicDatePicker defaultValue="2026-11-30" />);
      await open();
      await waitFor(() => {
        expect(day('Monday, November 30, 2026')).toHaveFocus();
      });
    });

    it('marks the selected day', async () => {
      render(<BasicDatePicker defaultValue="2026-11-30" />);
      await open();
      expect(within(screen.getByRole('gridcell', { selected: true })).getByRole('button')).toBe(
        day('Monday, November 30, 2026'),
      );
      expect(cellOf('Sunday, November 29, 2026')).toHaveAttribute('aria-selected', 'false');
    });

    it('keeps a single tab stop in the grid', async () => {
      render(<BasicDatePicker defaultValue="2026-11-30" />);
      await open();
      const tabbable = within(screen.getByRole('grid'))
        .getAllByRole('button')
        .filter((button) => button.tabIndex === 0);
      expect(tabbable).toHaveLength(1);
      expect(tabbable[0]).toHaveAttribute('data-date', '2026-11-30');
    });

    it('always shows six weeks', async () => {
      render(<BasicDatePicker defaultValue="2026-02-10" />);
      await open();
      expect(screen.getAllByRole('gridcell')).toHaveLength(42);
    });

    it('names the weekday columns in full', async () => {
      render(<BasicDatePicker defaultValue="2026-11-30" />);
      await open();
      const headers = screen.getAllByRole('columnheader');
      expect(headers[0]).toHaveTextContent('Sun');
      expect(headers[0]).toHaveAttribute('abbr', 'Sunday');
    });

    it('starts the week on the given day', async () => {
      render(<BasicDatePicker defaultValue="2026-11-30" weekStartsOn={1} />);
      await open();
      expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent('Mon');
    });

    it("starts the week on the locale's first day by default", async () => {
      render(<BasicDatePicker defaultValue="2026-11-30" locale="de-DE" />);
      await open();
      expect(screen.getAllByRole('columnheader')[0]).toHaveAttribute('abbr', 'Montag');
      expect(monthHeading()).toBe('November 2026');
    });

    it('applies a custom className', async () => {
      render(
        <DatePicker.Root>
          <DatePicker.Trigger />
          <DatePicker.Popup className="custom-popup" />
        </DatePicker.Root>,
      );
      await userEvent.click(screen.getByRole('button'));
      expect(await screen.findByRole('dialog')).toHaveClass('DatePicker-Popup', 'custom-popup');
    });

    it('closes on Escape and hands focus back to the trigger', async () => {
      render(<BasicDatePicker defaultValue="2026-11-30" />);
      await open();
      await userEvent.keyboard('{Escape}');
      await waitForClosed();
      expect(trigger()).toHaveFocus();
    });
  });

  describe('today', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 10, 18, 12));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('opens on today when no date is selected', async () => {
      render(<BasicDatePicker />);
      await open();
      expect(monthHeading()).toBe('November 2026');
      await waitFor(() => {
        expect(day('Wednesday, November 18, 2026')).toHaveFocus();
      });
    });

    it('marks today as the current date', async () => {
      render(<BasicDatePicker defaultValue="2026-11-30" />);
      await open();
      expect(day('Wednesday, November 18, 2026')).toHaveAttribute('aria-current', 'date');
      expect(day('Monday, November 30, 2026')).not.toHaveAttribute('aria-current');
    });

    it('opens on the nearest day in range when today is outside it', async () => {
      render(<BasicDatePicker min="2027-01-10" />);
      await open();
      expect(monthHeading()).toBe('January 2027');
      await waitFor(() => {
        expect(day('Sunday, January 10, 2027')).toHaveFocus();
      });
    });
  });

  describe('picking', () => {
    it('picks a clicked day, reports it as YYYY-MM-DD, and closes', async () => {
      const onValueChange = vi.fn();
      render(<BasicDatePicker defaultValue="2026-11-30" onValueChange={onValueChange} />);
      await open();
      await userEvent.click(day('Tuesday, November 17, 2026'));
      expect(onValueChange).toHaveBeenCalledWith('2026-11-17');
      await waitForClosed();
      expect(trigger()).toHaveTextContent('Nov 17, 2026');
      expect(trigger()).toHaveFocus();
    });

    it('picks a day shown from the next month', async () => {
      const onValueChange = vi.fn();
      render(<BasicDatePicker defaultValue="2026-11-30" onValueChange={onValueChange} />);
      await open();
      await userEvent.click(day('Thursday, December 3, 2026'));
      expect(onValueChange).toHaveBeenCalledWith('2026-12-03');
    });

    it('does not report picking the date that is already selected', async () => {
      const onValueChange = vi.fn();
      render(<BasicDatePicker defaultValue="2026-11-30" onValueChange={onValueChange} />);
      await open();
      await userEvent.click(day('Monday, November 30, 2026'));
      await waitForClosed();
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('leaves a controlled value to the caller', async () => {
      const onValueChange = vi.fn();
      render(<BasicDatePicker value="2026-11-30" onValueChange={onValueChange} />);
      await open();
      await userEvent.click(day('Tuesday, November 17, 2026'));
      expect(onValueChange).toHaveBeenCalledWith('2026-11-17');
      await waitForClosed();
      expect(trigger()).toHaveTextContent('Nov 30, 2026');
    });

    it('follows a controlled value', async () => {
      function Controlled() {
        const [value, setValue] = React.useState<string | null>('2026-11-30');
        return <BasicDatePicker value={value} onValueChange={setValue} />;
      }
      render(<Controlled />);
      await open();
      await userEvent.click(day('Tuesday, November 17, 2026'));
      await waitForClosed();
      expect(trigger()).toHaveTextContent('Nov 17, 2026');
    });

    it('reports opening and closing', async () => {
      const onOpenChange = vi.fn();
      render(<BasicDatePicker defaultValue="2026-11-30" onOpenChange={onOpenChange} />);
      await open();
      expect(onOpenChange).toHaveBeenLastCalledWith(true);
      await userEvent.click(day('Tuesday, November 17, 2026'));
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
    });
  });

  describe('keyboard', () => {
    async function openFocused(props: DatePickerRootProps = {}) {
      const defaultValue = props.defaultValue ?? '2026-11-18';
      render(<BasicDatePicker {...props} defaultValue={defaultValue} />);
      await open();
      await waitFor(() => {
        expect(dayOn(defaultValue)).toHaveFocus();
      });
    }

    it('moves a day with the left and right arrows', async () => {
      await openFocused();
      await userEvent.keyboard('{ArrowRight}');
      expect(dayOn('2026-11-19')).toHaveFocus();
      await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
      expect(dayOn('2026-11-17')).toHaveFocus();
    });

    it('moves a week with the up and down arrows', async () => {
      await openFocused();
      await userEvent.keyboard('{ArrowDown}');
      expect(dayOn('2026-11-25')).toHaveFocus();
      await userEvent.keyboard('{ArrowUp}{ArrowUp}');
      expect(dayOn('2026-11-11')).toHaveFocus();
    });

    it('moves to the ends of the week with Home and End', async () => {
      // 18 November 2026 is a Wednesday, in a Sunday-first week from the 15th to the 21st.
      await openFocused();
      await userEvent.keyboard('{Home}');
      expect(dayOn('2026-11-15')).toHaveFocus();
      await userEvent.keyboard('{End}');
      expect(dayOn('2026-11-21')).toHaveFocus();
    });

    it('moves a month with Page Up and Page Down, and a year with Shift', async () => {
      await openFocused();
      await userEvent.keyboard('{PageDown}');
      expect(dayOn('2026-12-18')).toHaveFocus();
      expect(monthHeading()).toBe('December 2026');
      await userEvent.keyboard('{Shift>}{PageUp}{/Shift}');
      expect(dayOn('2025-12-18')).toHaveFocus();
      expect(monthHeading()).toBe('December 2025');
    });

    it('turns the page when the arrows cross the end of the month', async () => {
      await openFocused({ defaultValue: '2026-11-30' });
      await userEvent.keyboard('{ArrowRight}');
      expect(dayOn('2026-12-01')).toHaveFocus();
      expect(monthHeading()).toBe('December 2026');
    });

    it('picks the focused day with Enter', async () => {
      const onValueChange = vi.fn();
      await openFocused({ onValueChange });
      await userEvent.keyboard('{ArrowRight}{Enter}');
      expect(onValueChange).toHaveBeenCalledWith('2026-11-19');
      await waitForClosed();
    });

    it('picks the focused day with Space', async () => {
      const onValueChange = vi.fn();
      await openFocused({ onValueChange });
      await userEvent.keyboard('{ArrowLeft} ');
      expect(onValueChange).toHaveBeenCalledWith('2026-11-17');
    });
  });

  describe('month buttons', () => {
    it('turn the page without taking focus off the button', async () => {
      render(<BasicDatePicker defaultValue="2026-11-30" />);
      await open();
      const next = screen.getByRole('button', { name: 'Next month' });
      await userEvent.click(next);
      expect(monthHeading()).toBe('December 2026');
      expect(next).toHaveFocus();
      await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
      await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
      expect(monthHeading()).toBe('October 2026');
    });

    it('take custom names', async () => {
      render(
        <DatePicker.Root>
          <DatePicker.Trigger />
          <DatePicker.Popup
            aria-label="Datum wählen"
            previousMonthLabel="Vorheriger Monat"
            nextMonthLabel="Nächster Monat"
          />
        </DatePicker.Root>,
      );
      await userEvent.click(screen.getByRole('button'));
      expect(await screen.findByRole('dialog', { name: 'Datum wählen' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Vorheriger Monat' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Nächster Monat' })).toBeInTheDocument();
    });

    it('stop at the months of min and max', async () => {
      render(<BasicDatePicker defaultValue="2026-11-15" min="2026-11-03" max="2026-12-20" />);
      await open();
      const previous = screen.getByRole('button', { name: 'Previous month' });
      const next = screen.getByRole('button', { name: 'Next month' });
      expect(previous).toHaveAttribute('aria-disabled', 'true');
      await userEvent.click(previous);
      expect(monthHeading()).toBe('November 2026');

      expect(next).not.toHaveAttribute('aria-disabled');
      await userEvent.click(next);
      expect(monthHeading()).toBe('December 2026');
      expect(next).toHaveAttribute('aria-disabled', 'true');
      // Disabling itself under the pointer must not drop focus out of the popup.
      expect(next).toHaveFocus();
    });
  });

  describe('min and max', () => {
    it('disables the days outside the range', async () => {
      render(<BasicDatePicker defaultValue="2026-11-15" min="2026-11-03" max="2026-11-27" />);
      await open();
      expect(day('Monday, November 2, 2026')).toBeDisabled();
      expect(day('Tuesday, November 3, 2026')).toBeEnabled();
      expect(day('Friday, November 27, 2026')).toBeEnabled();
      expect(day('Saturday, November 28, 2026')).toBeDisabled();
      expect(cellOf('Saturday, November 28, 2026')).toHaveAttribute('aria-disabled', 'true');
    });

    it('holds the keyboard inside the range', async () => {
      render(<BasicDatePicker defaultValue="2026-11-04" min="2026-11-03" />);
      await open();
      await waitFor(() => {
        expect(dayOn('2026-11-04')).toHaveFocus();
      });
      await userEvent.keyboard('{ArrowUp}');
      expect(dayOn('2026-11-03')).toHaveFocus();
      await userEvent.keyboard('{PageUp}');
      expect(dayOn('2026-11-03')).toHaveFocus();
      expect(monthHeading()).toBe('November 2026');
    });
  });

  describe('isDateUnavailable', () => {
    const weekends = (date: string) => [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());

    it('marks the days it turns down', async () => {
      render(<BasicDatePicker defaultValue="2026-11-18" isDateUnavailable={weekends} />);
      await open();
      const saturday = day('Saturday, November 21, 2026');
      expect(saturday).toHaveAttribute('aria-disabled', 'true');
      expect(saturday).toHaveAttribute('data-unavailable');
      expect(day('Friday, November 20, 2026')).not.toHaveAttribute('aria-disabled');
    });

    it('does not pick them when clicked', async () => {
      const onValueChange = vi.fn();
      render(
        <BasicDatePicker
          defaultValue="2026-11-18"
          isDateUnavailable={weekends}
          onValueChange={onValueChange}
        />,
      );
      await open();
      await userEvent.click(day('Saturday, November 21, 2026'));
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('lets the keyboard cross them but not pick them', async () => {
      const onValueChange = vi.fn();
      render(
        <BasicDatePicker
          defaultValue="2026-11-20"
          isDateUnavailable={weekends}
          onValueChange={onValueChange}
        />,
      );
      await open();
      await waitFor(() => {
        expect(dayOn('2026-11-20')).toHaveFocus();
      });
      await userEvent.keyboard('{ArrowRight}');
      expect(dayOn('2026-11-21')).toHaveFocus();
      await userEvent.keyboard('{Enter}');
      expect(onValueChange).not.toHaveBeenCalled();
      await userEvent.keyboard('{ArrowRight}{ArrowRight}{Enter}');
      expect(onValueChange).toHaveBeenCalledWith('2026-11-23');
    });
  });

  describe('forms', () => {
    it('submits the date as YYYY-MM-DD under its name', () => {
      render(
        <form data-testid="form">
          <BasicDatePicker name="due" defaultValue="2026-11-30" />
        </form>,
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      expect(new FormData(form).get('due')).toBe('2026-11-30');
    });

    it('submits an empty value while no date is selected', () => {
      render(
        <form data-testid="form">
          <BasicDatePicker name="due" />
        </form>,
      );
      expect(new FormData(screen.getByTestId('form') as HTMLFormElement).get('due')).toBe('');
    });

    it('updates the submitted value when a day is picked', async () => {
      render(
        <form data-testid="form">
          <BasicDatePicker name="due" defaultValue="2026-11-30" />
        </form>,
      );
      await open();
      await userEvent.click(day('Tuesday, November 17, 2026'));
      const form = screen.getByTestId('form') as HTMLFormElement;
      expect(new FormData(form).get('due')).toBe('2026-11-17');
    });

    it('holds a required form back while no date is selected', () => {
      render(
        <form data-testid="form">
          <BasicDatePicker name="due" required />
        </form>,
      );
      expect((screen.getByTestId('form') as HTMLFormElement).checkValidity()).toBe(false);
    });

    it('lets a required form through once a date is selected', () => {
      render(
        <form data-testid="form">
          <BasicDatePicker name="due" required defaultValue="2026-11-30" />
        </form>,
      );
      expect((screen.getByTestId('form') as HTMLFormElement).checkValidity()).toBe(true);
    });

    it('leaves a disabled picker out of the submission', () => {
      render(
        <form data-testid="form">
          <BasicDatePicker name="due" defaultValue="2026-11-30" disabled />
        </form>,
      );
      expect(new FormData(screen.getByTestId('form') as HTMLFormElement).has('due')).toBe(false);
    });

    it('keeps the form input out of the tab order and the accessibility tree', () => {
      render(<BasicDatePicker name="due" />);
      // Hidden from the accessibility tree, so only a query that includes hidden elements finds it.
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      const input = screen.getByRole('textbox', { hidden: true });
      expect(input).toHaveAttribute('name', 'due');
      expect(input).toHaveAttribute('tabindex', '-1');
      expect(input).toHaveAttribute('aria-hidden', 'true');
    });
  });

  it('says where a part has to go when it is used outside the root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<DatePicker.Trigger />)).toThrow(
      '<DatePicker.Trigger> must be placed inside <DatePicker.Root>.',
    );
    vi.mocked(console.error).mockRestore();
  });
});
