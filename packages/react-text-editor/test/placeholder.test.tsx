import { act, cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);

describe('placeholder', () => {
  it('shows the command hint in an empty document', () => {
    render(<Editor defaultContent="<p></p>" />);

    expect(screen.getByText("Press '/' for commands")).toBeTruthy();
  });

  it('hides once the paragraph has content', () => {
    render(<Editor defaultContent="<p>hi</p>" />);

    expect(screen.queryByText("Press '/' for commands")).toBeNull();
  });

  it('does not show inside an empty list item', () => {
    render(<Editor defaultContent="<ul><li><p></p></li></ul>" />);

    expect(screen.queryByText("Press '/' for commands")).toBeNull();
  });

  it('does not show inside an empty table cell', () => {
    render(<Editor defaultContent="<table><tbody><tr><td><p></p></td></tr></tbody></table>" />);

    expect(screen.queryByText("Press '/' for commands")).toBeNull();
  });

  it('disappears as soon as the user types', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    expect(screen.getByText("Press '/' for commands")).toBeTruthy();

    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('a'));
    });

    expect(screen.queryByText("Press '/' for commands")).toBeNull();
  });

  it('never leaks into the serialized HTML', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);

    expect(ref.current!.getHTML()).toBe('<p></p>');
  });

  it('can be customized with the placeholder prop', () => {
    render(<Editor defaultContent="<p></p>" placeholder="Start writing…" />);

    expect(screen.getByText('Start writing…')).toBeTruthy();
  });

  it('can be disabled with an empty placeholder', () => {
    render(<Editor defaultContent="<p></p>" placeholder="" />);

    expect(screen.queryByText("Press '/' for commands")).toBeNull();
  });
});
