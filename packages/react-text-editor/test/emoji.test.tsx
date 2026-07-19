import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

// emoji-mart's <Picker> renders a custom element backed by a ~1.5MB emoji
// database into a shadow root — overkill (and flaky) under jsdom. Stand in a
// tiny picker that fires `onEmojiSelect` with a native emoji on click, so we can
// drive the same selection flow the real picker would.
vi.mock('@emoji-mart/data', () => ({ default: {} }));
vi.mock('@emoji-mart/react', () => ({
  default: ({ onEmojiSelect }: { onEmojiSelect: (emoji: { native: string }) => void }) => (
    <button type="button" onClick={() => onEmojiSelect({ native: '😀' })}>
      grinning
    </button>
  ),
}));

import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);

describe('emoji', () => {
  it('lists Emoji under the Inline group of the slash menu', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });

    await screen.findByText('Emoji');
    // Sits in the "Inline" section, beside Date.
    expect(screen.getByText('Inline')).toBeTruthy();
  });

  it('opens the picker on select and inserts the chosen emoji inline', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });

    fireEvent.click(await screen.findByText('Emoji'));

    // The picker popup opens at the caret.
    expect(await screen.findByRole('dialog', { name: 'Pick an emoji' })).toBeTruthy();

    // Choosing an emoji drops its native character inline and closes the popup.
    fireEvent.click(screen.getByText('grinning'));

    expect(ref.current!.getHTML()).toBe('<p>😀</p>');
    expect(screen.queryByRole('dialog', { name: 'Pick an emoji' })).toBeNull();
    // The caret lands just after the inserted emoji so typing continues.
    expect(view.state.selection.empty).toBe(true);
  });

  it('dismisses the picker on Escape without inserting', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });
    fireEvent.click(await screen.findByText('Emoji'));
    await screen.findByRole('dialog', { name: 'Pick an emoji' });

    act(() => {
      fireEvent.keyDown(view.dom, { key: 'Escape' });
    });

    expect(screen.queryByRole('dialog', { name: 'Pick an emoji' })).toBeNull();
    expect(ref.current!.getHTML()).toBe('<p></p>');
  });
});
