import { act, cleanup, render } from '@testing-library/react';
import { NodeSelection, TextSelection } from 'prosemirror-state';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);

/** Render an editor over `html` and return its live handle. */
function mount(html: string): EditorHandle {
  const ref = createRef<EditorHandle>();
  render(<Editor ref={ref} defaultContent={html} />);
  return ref.current!;
}

const halo = () => document.querySelector('.pm-selection-halo');

describe('selection halo', () => {
  it('shows over a block on a NodeSelection', () => {
    const view = mount('<p>Hello</p>').view!;
    expect(halo()).toBeNull();

    // Select the paragraph itself (what the block handle does on click).
    act(() => {
      view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 0)));
    });
    expect(halo()).not.toBeNull();
  });

  it('clears when the selection becomes a text range or caret', () => {
    const view = mount('<p>Hello</p>').view!;
    act(() => {
      view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 0)));
    });
    expect(halo()).not.toBeNull();

    act(() => {
      view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 1, 4)));
    });
    expect(halo()).toBeNull();
  });
});
