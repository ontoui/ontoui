import { act, fireEvent } from '@testing-library/react';
import { TextSelection } from 'prosemirror-state';

import type { EditorHandle } from '../src/index.js';

/** Focus the view and select the document range `[from, to]`. */
export function focusAndSelect(view: EditorHandle['view'], from: number, to: number) {
  const v = view!;
  act(() => {
    fireEvent.focus(v.dom);
    v.dispatch(v.state.tr.setSelection(TextSelection.create(v.state.doc, from, to)));
  });
}

/** Put the caret inside the first text node containing `needle`. */
export function caretIn(view: EditorHandle['view'], needle: string) {
  const v = view!;
  let pos = -1;
  v.state.doc.descendants((node, p) => {
    if (pos === -1 && node.isText && node.text?.includes(needle)) pos = p + 1;
    return pos === -1;
  });
  act(() => {
    v.dispatch(v.state.tr.setSelection(TextSelection.create(v.state.doc, pos)));
  });
}
