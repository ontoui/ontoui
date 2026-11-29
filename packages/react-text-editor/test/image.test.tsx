import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NodeSelection, TextSelection } from 'prosemirror-state';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);

describe('image', () => {
  /** Insert "/" and pick the Image command, returning the view. */
  async function pickImage(ref: ReturnType<typeof createRef<EditorHandle>>) {
    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });
    fireEvent.click(await screen.findByText('Image'));
    return view;
  }

  it('inserts a placeholder and opens the embed popup on select', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    await pickImage(ref);

    // The placeholder block is in the document with its "Add image" affordance.
    expect(await screen.findByText('Add image')).toBeTruthy();
    let found = false;
    ref.current!.view!.state.doc.descendants((node) => {
      if (node.type.name === 'image_placeholder') found = true;
    });
    expect(found).toBe(true);

    // ...and the popup opens straight away, no extra click needed.
    const upload = await screen.findByRole('button', { name: 'Upload' });
    expect((upload as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Link' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Embed image' })).toBeTruthy();
  });

  it('embeds an image from a URL link', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    await pickImage(ref);

    fireEvent.change(await screen.findByPlaceholderText('Paste the image link…'), {
      target: { value: 'https://example.com/cat.png' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Embed image' }));

    // The placeholder is gone, replaced by an image node with the src.
    const srcs: string[] = [];
    ref.current!.view!.state.doc.descendants((node) => {
      if (node.type.name === 'image') srcs.push(String(node.attrs.src));
      if (node.type.name === 'image_placeholder') srcs.push('PLACEHOLDER');
    });
    expect(srcs).toEqual(['https://example.com/cat.png']);
    expect(ref.current!.getHTML()).toContain('https://example.com/cat.png');
    // Popup closes after embedding.
    expect(screen.queryByRole('button', { name: 'Embed image' })).toBeNull();
  });

  it('reopens the popup when the placeholder is clicked', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    const view = await pickImage(ref);

    // Dismiss the auto-opened popup with Escape.
    await screen.findByRole('button', { name: 'Embed image' });
    act(() => {
      fireEvent.keyDown(view.dom, { key: 'Escape' });
    });
    expect(screen.queryByRole('button', { name: 'Embed image' })).toBeNull();

    // Clicking the placeholder block opens it again.
    fireEvent.click(screen.getByText('Add image'));
    expect(await screen.findByRole('button', { name: 'Embed image' })).toBeTruthy();
  });

  it('inserts and node-selects the placeholder when a block follows', async () => {
    // Regression: with a trailing block, `replaceSelectionWith` lands the
    // selection inside that next block rather than on the placeholder, which
    // used to throw in `NodeSelection.create` (null `nodeAfter`).
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p><p></p>" />);
    const view = ref.current!.view!;
    // Put the caret in the first paragraph, ahead of the trailing one.
    act(() => {
      view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 1)));
    });
    await pickImage(ref);

    // The placeholder is node-selected (so its popup opens), not the next block.
    const { selection } = view.state;
    expect(selection instanceof NodeSelection).toBe(true);
    expect((selection as NodeSelection).node.type.name).toBe('image_placeholder');
    // ...and a textblock still follows it for the caret to land in.
    const after = view.state.doc.resolve(selection.to);
    expect(after.nodeAfter?.isTextblock).toBe(true);
    expect(await screen.findByText('Add image')).toBeTruthy();
  });
});
