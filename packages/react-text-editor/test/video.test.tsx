import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);

describe('video', () => {
  /** Insert "/" and pick the Video command, returning the view. */
  async function pickVideo(ref: ReturnType<typeof createRef<EditorHandle>>) {
    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });
    fireEvent.click(await screen.findByText('Video'));
    return view;
  }

  it('inserts a placeholder and opens the embed popup on select', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    await pickVideo(ref);

    // The placeholder block is in the document with its "Add video" affordance.
    expect(await screen.findByText('Add video')).toBeTruthy();
    let found = false;
    ref.current!.view!.state.doc.descendants((node) => {
      if (node.type.name === 'video_placeholder') found = true;
    });
    expect(found).toBe(true);

    // ...and the popup opens straight away, no extra click needed.
    const upload = await screen.findByRole('button', { name: 'Upload' });
    expect((upload as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Link' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Embed video' })).toBeTruthy();
  });

  it('embeds a video from a URL link', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    await pickVideo(ref);

    fireEvent.change(await screen.findByPlaceholderText('Paste the video link…'), {
      target: { value: 'https://example.com/clip.mp4' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Embed video' }));

    // The placeholder is gone, replaced by a video node with the src.
    const srcs: string[] = [];
    ref.current!.view!.state.doc.descendants((node) => {
      if (node.type.name === 'video') srcs.push(String(node.attrs.src));
      if (node.type.name === 'video_placeholder') srcs.push('PLACEHOLDER');
    });
    expect(srcs).toEqual(['https://example.com/clip.mp4']);
    expect(ref.current!.getHTML()).toContain('https://example.com/clip.mp4');
    // Popup closes after embedding.
    expect(screen.queryByRole('button', { name: 'Embed video' })).toBeNull();
  });

  it('reopens the popup when the placeholder is clicked', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    const view = await pickVideo(ref);

    // Dismiss the auto-opened popup with Escape.
    await screen.findByRole('button', { name: 'Embed video' });
    act(() => {
      fireEvent.keyDown(view.dom, { key: 'Escape' });
    });
    expect(screen.queryByRole('button', { name: 'Embed video' })).toBeNull();

    // Clicking the placeholder block opens it again.
    fireEvent.click(screen.getByText('Add video'));
    expect(await screen.findByRole('button', { name: 'Embed video' })).toBeTruthy();
  });
});
