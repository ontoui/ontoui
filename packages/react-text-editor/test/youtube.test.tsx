import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);

describe('youtube', () => {
  /** Insert "/" and pick the YouTube command, returning the view. */
  async function pickYouTube(ref: ReturnType<typeof createRef<EditorHandle>>) {
    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });
    fireEvent.click(await screen.findByText('YouTube'));
    return view;
  }

  it('inserts a placeholder and opens a tab-less embed popup on select', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    await pickYouTube(ref);

    // The placeholder block is in the document with its "Add YouTube video"
    // affordance.
    expect(await screen.findByText('Add YouTube video')).toBeTruthy();
    let found = false;
    ref.current!.view!.state.doc.descendants((node) => {
      if (node.type.name === 'youtube_placeholder') found = true;
    });
    expect(found).toBe(true);

    // ...and the popup opens straight away with just the link field — no source
    // tabs, unlike the video popup.
    expect(await screen.findByPlaceholderText('Paste a YouTube link…')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Embed video' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Upload' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Link' })).toBeNull();
  });

  it('embeds a YouTube video, normalizing a watch URL to an embed URL', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    await pickYouTube(ref);

    fireEvent.change(await screen.findByPlaceholderText('Paste a YouTube link…'), {
      target: { value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Embed video' }));

    // The placeholder is gone, replaced by a youtube node with the embed src.
    const srcs: string[] = [];
    ref.current!.view!.state.doc.descendants((node) => {
      if (node.type.name === 'youtube') srcs.push(String(node.attrs.src));
      if (node.type.name === 'youtube_placeholder') srcs.push('PLACEHOLDER');
    });
    expect(srcs).toEqual(['https://www.youtube.com/embed/dQw4w9WgXcQ']);
    expect(ref.current!.getHTML()).toContain('https://www.youtube.com/embed/dQw4w9WgXcQ');
    // Popup closes after embedding.
    expect(screen.queryByRole('button', { name: 'Embed video' })).toBeNull();
  });

  it('reopens the popup when the placeholder is clicked', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    const view = await pickYouTube(ref);

    // Dismiss the auto-opened popup with Escape.
    await screen.findByRole('button', { name: 'Embed video' });
    act(() => {
      fireEvent.keyDown(view.dom, { key: 'Escape' });
    });
    expect(screen.queryByRole('button', { name: 'Embed video' })).toBeNull();

    // Clicking the placeholder block opens it again.
    fireEvent.click(screen.getByText('Add YouTube video'));
    expect(await screen.findByRole('button', { name: 'Embed video' })).toBeTruthy();
  });
});
