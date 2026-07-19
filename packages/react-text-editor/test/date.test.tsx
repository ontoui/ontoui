import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';
import { todayISO } from '../src/date/spec.js';

afterEach(cleanup);

describe('date chip', () => {
  it('inserts a chip defaulting to today on select', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });

    fireEvent.click(await screen.findByText('Date'));

    // A `date` chip carrying today's value lands inline in the paragraph, with
    // the caret after it so typing continues.
    expect(ref.current!.getHTML()).toContain(`data-date="${todayISO()}"`);
    expect(view.state.selection.empty).toBe(true);
  });

  it('opens a picker on click and updates the chip on change', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });
    fireEvent.click(await screen.findByText('Date'));

    // Click the chip to open the picker. (Outside Shopify App Home the popup
    // falls back to a native date input.)
    fireEvent.click(await screen.findByRole('button', { name: 'Change date' }));
    const input = (await screen.findByLabelText('Pick a date')).querySelector(
      'input[type=date]',
    ) as HTMLInputElement;
    expect(input).toBeTruthy();

    act(() => {
      fireEvent.change(input, { target: { value: '2030-01-15' } });
    });

    expect(ref.current!.getHTML()).toContain('data-date="2030-01-15"');
    // Picking a date dismisses the popup.
    expect(screen.queryByLabelText('Pick a date')).toBeNull();
  });

  it('round-trips a date chip through defaultContent', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent={'<p><span data-date="2026-06-24">x</span></p>'} />);

    expect(ref.current!.getHTML()).toContain('data-date="2026-06-24"');
  });
});
