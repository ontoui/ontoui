import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);

describe('vimeo', () => {
  /** Insert "/" and pick the Vimeo command, returning the view. */
  async function pickVimeo(ref: ReturnType<typeof createRef<EditorHandle>>) {
    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });
    fireEvent.click(await screen.findByText('Vimeo'));
    return view;
  }

  it('inserts a placeholder and opens a tab-less embed popup on select', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    await pickVimeo(ref);

    expect(await screen.findByText('Add Vimeo video')).toBeTruthy();
    let found = false;
    ref.current!.view!.state.doc.descendants((node) => {
      if (node.type.name === 'vimeo_placeholder') found = true;
    });
    expect(found).toBe(true);

    // The popup opens straight away with just the link field — no source tabs.
    expect(await screen.findByPlaceholderText('Paste a Vimeo link…')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Embed video' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Upload' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Link' })).toBeNull();
  });

  it('embeds a Vimeo video, normalizing a share URL to a player URL', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    await pickVimeo(ref);

    fireEvent.change(await screen.findByPlaceholderText('Paste a Vimeo link…'), {
      target: { value: 'https://vimeo.com/76979871' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Embed video' }));

    const srcs: string[] = [];
    ref.current!.view!.state.doc.descendants((node) => {
      if (node.type.name === 'vimeo') srcs.push(String(node.attrs.src));
      if (node.type.name === 'vimeo_placeholder') srcs.push('PLACEHOLDER');
    });
    expect(srcs).toEqual(['https://player.vimeo.com/video/76979871']);
    expect(ref.current!.getHTML()).toContain('https://player.vimeo.com/video/76979871');
    expect(screen.queryByRole('button', { name: 'Embed video' })).toBeNull();
  });

  it('reopens the popup when the placeholder is clicked', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    const view = await pickVimeo(ref);

    await screen.findByRole('button', { name: 'Embed video' });
    act(() => {
      fireEvent.keyDown(view.dom, { key: 'Escape' });
    });
    expect(screen.queryByRole('button', { name: 'Embed video' })).toBeNull();

    fireEvent.click(screen.getByText('Add Vimeo video'));
    expect(await screen.findByRole('button', { name: 'Embed video' })).toBeTruthy();
  });
});
