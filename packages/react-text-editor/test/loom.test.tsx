import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);

describe('loom', () => {
  /** Insert "/" and pick the Loom command, returning the view. */
  async function pickLoom(ref: ReturnType<typeof createRef<EditorHandle>>) {
    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });
    fireEvent.click(await screen.findByText('Loom'));
    return view;
  }

  it('inserts a placeholder and opens a tab-less embed popup on select', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    await pickLoom(ref);

    expect(await screen.findByText('Add Loom video')).toBeTruthy();
    let found = false;
    ref.current!.view!.state.doc.descendants((node) => {
      if (node.type.name === 'loom_placeholder') found = true;
    });
    expect(found).toBe(true);

    // The popup opens straight away with just the link field — no source tabs.
    expect(await screen.findByPlaceholderText('Paste a Loom link…')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Embed video' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Upload' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Link' })).toBeNull();
  });

  it('embeds a Loom video, normalizing a share URL to an embed URL', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    await pickLoom(ref);

    fireEvent.change(await screen.findByPlaceholderText('Paste a Loom link…'), {
      target: { value: 'https://www.loom.com/share/abcdef1234567890?sid=xyz' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Embed video' }));

    const srcs: string[] = [];
    ref.current!.view!.state.doc.descendants((node) => {
      if (node.type.name === 'loom') srcs.push(String(node.attrs.src));
      if (node.type.name === 'loom_placeholder') srcs.push('PLACEHOLDER');
    });
    expect(srcs).toEqual(['https://www.loom.com/embed/abcdef1234567890']);
    expect(ref.current!.getHTML()).toContain('https://www.loom.com/embed/abcdef1234567890');
    expect(screen.queryByRole('button', { name: 'Embed video' })).toBeNull();
  });

  it('reopens the popup when the placeholder is clicked', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    const view = await pickLoom(ref);

    await screen.findByRole('button', { name: 'Embed video' });
    act(() => {
      fireEvent.keyDown(view.dom, { key: 'Escape' });
    });
    expect(screen.queryByRole('button', { name: 'Embed video' })).toBeNull();

    fireEvent.click(screen.getByText('Add Loom video'));
    expect(await screen.findByRole('button', { name: 'Embed video' })).toBeTruthy();
  });
});
