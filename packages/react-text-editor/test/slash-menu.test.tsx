import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);

describe('slash menu', () => {
  it('opens on `/` and converts the block to a heading on select', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });

    // All four heading items are listed.
    await screen.findByText('Heading 1');
    expect(screen.getByText('Heading 2')).toBeTruthy();
    expect(screen.getByText('Heading 3')).toBeTruthy();
    expect(screen.getByText('Heading 4')).toBeTruthy();

    fireEvent.click(screen.getByText('Heading 2'));

    expect(ref.current!.getHTML()).toBe('<h2></h2>');
    // Menu closes once a block has been chosen.
    expect(screen.queryByText('Heading 2')).toBeNull();
  });

  it('converts the block to a level-4 heading on select', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });

    fireEvent.click(await screen.findByText('Heading 4'));

    expect(ref.current!.getHTML()).toBe('<h4></h4>');
  });

  it('selects the highlighted item on Enter instead of breaking the line', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });
    act(() => {
      fireEvent.keyDown(view.dom, { key: 'Enter' });
    });

    // Default highlight is the first item (Heading 1), not a new paragraph.
    expect(ref.current!.getHTML()).toBe('<h1></h1>');
  });

  it('moves the highlight with the arrow keys before selecting', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });
    act(() => {
      fireEvent.keyDown(view.dom, { key: 'ArrowDown' });
      fireEvent.keyDown(view.dom, { key: 'ArrowDown' });
      fireEvent.keyDown(view.dom, { key: 'Enter' });
    });

    expect(ref.current!.getHTML()).toBe('<h3></h3>');
  });

  it('wraps the block in a bullet list on select', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>milk</p>" />);

    const view = ref.current!.view!;
    // Caret starts at the block start, so `/` lands before "milk".
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });

    fireEvent.click(await screen.findByText('Bullet List'));

    expect(ref.current!.getHTML()).toBe('<ul><li><p>milk</p></li></ul>');
  });

  it('wraps the block in an ordered list on select', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });

    fireEvent.click(await screen.findByText('Numbered List'));

    expect(ref.current!.getHTML()).toBe('<ol><li><p></p></li></ol>');
  });

  it('wraps the block in a blockquote on select', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>milk</p>" />);

    const view = ref.current!.view!;
    // Caret starts at the block start, so `/` lands before "milk".
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });

    fireEvent.click(await screen.findByText('Quote'));

    expect(ref.current!.getHTML()).toBe('<blockquote><p>milk</p></blockquote>');
  });

  it('inserts a horizontal divider followed by an empty paragraph on select', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });

    fireEvent.click(await screen.findByText('Divider'));

    // The rule lands first, with a fresh paragraph after it for the caret.
    expect(ref.current!.getHTML()).toBe('<hr><p></p>');
    const sel = view.state.selection;
    expect(sel.empty).toBe(true);
    expect(sel.$from.parent.type.name).toBe('paragraph');
  });

  it('filters items by the typed query', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/h1'));
    });

    await screen.findByText('Heading 1');
    expect(screen.queryByText('Heading 2')).toBeNull();
    expect(screen.queryByText('Heading 3')).toBeNull();
  });

  it('can be disabled', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" slashMenu={false} />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });

    expect(screen.queryByText('Heading 1')).toBeNull();
    expect(ref.current!.getHTML()).toBe('<p>/</p>');
  });
});
