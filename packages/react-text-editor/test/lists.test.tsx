import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { TextSelection } from 'prosemirror-state';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';
import { caretIn } from './helpers.js';

afterEach(cleanup);

describe('list editing', () => {
  it('starts a new item on Enter', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<ul><li><p>one</p></li></ul>" />);

    const view = ref.current!.view!;
    act(() => {
      // Caret at the end of "one".
      view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 6)));
      fireEvent.keyDown(view.dom, { key: 'Enter' });
    });

    expect(ref.current!.getHTML()).toBe('<ul><li><p>one</p></li><li><p></p></li></ul>');
  });

  it('keeps the soft break within the item on Shift+Enter', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<ul><li><p>one</p></li></ul>" />);

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 6)));
      fireEvent.keyDown(view.dom, { key: 'Enter', shiftKey: true });
    });

    expect(ref.current!.getHTML()).toBe('<ul><li><p>one</p><p></p></li></ul>');
  });

  it('indents an item under its predecessor on Tab', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<ul><li><p>one</p></li><li><p>two</p></li></ul>" />);

    const view = ref.current!.view!;
    caretIn(view, 'two');
    act(() => {
      fireEvent.keyDown(view.dom, { key: 'Tab' });
    });

    expect(ref.current!.getHTML()).toBe('<ul><li><p>one</p><ul><li><p>two</p></li></ul></li></ul>');
  });

  it('outdents a nested item on Shift+Tab', () => {
    const ref = createRef<EditorHandle>();
    render(
      <Editor
        ref={ref}
        defaultContent="<ul><li><p>one</p><ul><li><p>two</p></li></ul></li></ul>"
      />,
    );

    const view = ref.current!.view!;
    caretIn(view, 'two');
    act(() => {
      fireEvent.keyDown(view.dom, { key: 'Tab', shiftKey: true });
    });

    expect(ref.current!.getHTML()).toBe('<ul><li><p>one</p></li><li><p>two</p></li></ul>');
  });

  it('refuses to indent beyond two levels', () => {
    const nested = '<ul><li><p>one</p><ul><li><p>two</p></li><li><p>three</p></li></ul></li></ul>';
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent={nested} />);

    const view = ref.current!.view!;
    // "three" already sits at the second level and has a predecessor, so a
    // plain `sinkListItem` would nest it further — the cap must block it.
    caretIn(view, 'three');
    act(() => {
      fireEvent.keyDown(view.dom, { key: 'Tab' });
    });

    expect(ref.current!.getHTML()).toBe(nested);
  });
});
