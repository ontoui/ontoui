import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NodeSelection, TextSelection } from 'prosemirror-state';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';
import { focusAndSelect } from './helpers.js';

afterEach(cleanup);

describe('floating toolbar', () => {
  it('appears on a text selection with the four formatting buttons', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);

    focusAndSelect(ref.current!.view, 1, 6);

    await screen.findByRole('button', { name: 'Bold' });
    for (const name of ['Italic', 'Underline', 'Strikethrough']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
  });

  it('waits for the mouse button to release before appearing', async () => {
    // jsdom has no layout engine, so ProseMirror's built-in mousedown handler
    // throws when it probes the document via `elementFromPoint`. Stub it.
    document.elementFromPoint = () => null;
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);

    const view = ref.current!.view!;
    act(() => {
      fireEvent.focus(view.dom);
      // Start a drag-selection: mouse is down while the selection grows.
      fireEvent.mouseDown(view.dom);
      view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 1, 6)));
    });

    // Still dragging — no toolbar yet, even though the selection is non-empty.
    expect(screen.queryByRole('button', { name: 'Bold' })).toBeNull();

    // Releasing the button finalizes the selection and reveals the toolbar.
    act(() => {
      fireEvent.mouseUp(window);
    });

    await screen.findByRole('button', { name: 'Bold' });
  });

  it('does not appear when the selection is empty', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);

    act(() => {
      fireEvent.focus(ref.current!.view!.dom);
    });

    expect(screen.queryByRole('button', { name: 'Bold' })).toBeNull();
  });

  it('does not appear when a divider node is selected', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<hr><p>x</p>" />);

    const view = ref.current!.view!;
    act(() => {
      fireEvent.focus(view.dom);
      // Select the divider itself (a node selection, not a text range).
      view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 0)));
    });

    expect(screen.queryByRole('button', { name: 'Bold' })).toBeNull();
  });

  it('does not appear when a whole text block is node-selected', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);

    const view = ref.current!.view!;
    act(() => {
      fireEvent.focus(view.dom);
      // Select the paragraph as a block (the block-handle gesture), not a
      // text range — the inline toolbar should stay hidden.
      view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 0)));
    });

    expect(screen.queryByRole('button', { name: 'Bold' })).toBeNull();
  });

  it('toggles underline over the selection', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);

    focusAndSelect(ref.current!.view, 1, 6);

    fireEvent.click(await screen.findByRole('button', { name: 'Underline' }));
    expect(ref.current!.getHTML()).toBe('<p><u>hello</u></p>');
  });

  it('reflects active marks with aria-pressed', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p><strong>hello</strong></p>" />);

    focusAndSelect(ref.current!.view, 1, 6);

    const bold = await screen.findByRole('button', { name: 'Bold' });
    expect(bold.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Italic' }).getAttribute('aria-pressed')).toBe(
      'false',
    );
  });

  it('shows a Link button on a text selection', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);

    focusAndSelect(ref.current!.view, 1, 6);

    await screen.findByRole('button', { name: 'Link' });
  });

  it('applies a link to the selection via the popup', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);

    focusAndSelect(ref.current!.view, 1, 6);

    fireEvent.click(await screen.findByRole('button', { name: 'Link' }));

    const input = await screen.findByLabelText('Link URL');
    fireEvent.change(input, { target: { value: 'https://example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(ref.current!.getHTML()).toBe('<p><a href="https://example.com">hello</a></p>');
  });

  it('keeps the toolbar (now link-active) after creating a link', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);

    focusAndSelect(ref.current!.view, 1, 6);
    fireEvent.click(await screen.findByRole('button', { name: 'Link' }));
    fireEvent.change(await screen.findByLabelText('Link URL'), {
      target: { value: 'https://example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    // The toolbar stays put over the selection, reflecting the new link.
    const link = await screen.findByRole('button', { name: 'Link' });
    expect(link.getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByLabelText('Link URL')).toBeNull();
  });

  it('accepts a link without a protocol', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);

    focusAndSelect(ref.current!.view, 1, 6);

    fireEvent.click(await screen.findByRole('button', { name: 'Link' }));

    const input = await screen.findByLabelText('Link URL');
    fireEvent.change(input, { target: { value: 'example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(ref.current!.getHTML()).toBe('<p><a href="example.com">hello</a></p>');
  });

  it('keeps the toolbar open while the link popup is shown', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);

    focusAndSelect(ref.current!.view, 1, 6);
    fireEvent.click(await screen.findByRole('button', { name: 'Link' }));

    // Opening the popup moves focus to its URL field, blurring the editor; the
    // toolbar must stay put so both show at once.
    act(() => {
      fireEvent.blur(ref.current!.view!.dom);
    });

    expect(await screen.findByLabelText('Link URL')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bold' })).toBeTruthy();
  });

  it('marks the Link button active and removes an existing link', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent='<p><a href="https://example.com">hello</a></p>' />);

    focusAndSelect(ref.current!.view, 1, 6);

    const link = await screen.findByRole('button', { name: 'Link' });
    expect(link.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(link);
    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }));

    expect(ref.current!.getHTML()).toBe('<p>hello</p>');
  });

  it('opens a clicked link in a new tab', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent='<p><a href="https://example.com">hello</a></p>' />);

    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    fireEvent.click(ref.current!.view!.dom.querySelector('a')!);

    expect(open).toHaveBeenCalledWith('https://example.com', '_blank', 'noopener,noreferrer');
    open.mockRestore();
  });

  it('shows a tooltip with the URL and an Edit button on link hover', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent='<p><a href="https://example.com">hello</a></p>' />);

    act(() => {
      fireEvent.mouseOver(ref.current!.view!.dom.querySelector('a')!);
    });

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip.textContent).toContain('https://example.com');
    expect(screen.getByRole('button', { name: 'Edit' })).toBeTruthy();
  });

  it('edits a link from the tooltip Edit button', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent='<p><a href="https://example.com">hello</a></p>' />);

    act(() => {
      fireEvent.mouseOver(ref.current!.view!.dom.querySelector('a')!);
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));

    const input = (await screen.findByLabelText('Link URL')) as HTMLInputElement;
    expect(input.value).toBe('https://example.com');
    fireEvent.change(input, { target: { value: 'https://changed.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(ref.current!.getHTML()).toBe('<p><a href="https://changed.com">hello</a></p>');
  });

  it('can be disabled with floatingToolbar={false}', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" floatingToolbar={false} />);

    focusAndSelect(ref.current!.view, 1, 6);

    expect(screen.queryByRole('button', { name: 'Bold' })).toBeNull();
  });
});
