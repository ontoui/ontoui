import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);

describe('file', () => {
  /** Insert "/" and pick the File command, returning the view. */
  async function pickFile(ref: ReturnType<typeof createRef<EditorHandle>>) {
    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });
    fireEvent.click(await screen.findByText('File'));
    return view;
  }

  it('inserts a placeholder and opens the attach popup on select', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    await pickFile(ref);

    // The placeholder block is in the document with its "Add file" affordance.
    expect(await screen.findByText('Add file')).toBeTruthy();
    let found = false;
    ref.current!.view!.state.doc.descendants((node) => {
      if (node.type.name === 'file_placeholder') found = true;
    });
    expect(found).toBe(true);

    // ...and the popup opens straight away, no extra click needed.
    const upload = await screen.findByRole('button', { name: 'Upload' });
    expect((upload as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Link' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Attach file' })).toBeTruthy();
  });

  it('attaches a file from a URL link', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    await pickFile(ref);

    fireEvent.change(await screen.findByPlaceholderText('Paste the file link…'), {
      target: { value: 'https://example.com/report.pdf' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Attach file' }));

    // The placeholder is gone, replaced by a file node with the href.
    const hrefs: string[] = [];
    ref.current!.view!.state.doc.descendants((node) => {
      if (node.type.name === 'file') hrefs.push(String(node.attrs.href));
      if (node.type.name === 'file_placeholder') hrefs.push('PLACEHOLDER');
    });
    expect(hrefs).toEqual(['https://example.com/report.pdf']);
    expect(ref.current!.getHTML()).toContain('https://example.com/report.pdf');
    // Popup closes after attaching.
    expect(screen.queryByRole('button', { name: 'Attach file' })).toBeNull();
  });

  it('reopens the popup when the placeholder is clicked', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    const view = await pickFile(ref);

    // Dismiss the auto-opened popup with Escape.
    await screen.findByRole('button', { name: 'Attach file' });
    act(() => {
      fireEvent.keyDown(view.dom, { key: 'Escape' });
    });
    expect(screen.queryByRole('button', { name: 'Attach file' })).toBeNull();

    // Clicking the placeholder block opens it again.
    fireEvent.click(screen.getByText('Add file'));
    expect(await screen.findByRole('button', { name: 'Attach file' })).toBeTruthy();
  });
});
