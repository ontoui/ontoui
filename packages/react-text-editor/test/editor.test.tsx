import { act, cleanup, render } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);

describe('<Editor />', () => {
  it('renders a ProseMirror editing surface', () => {
    const { container } = render(<Editor />);

    expect(container.querySelector('.ProseMirror')).not.toBeNull();
  });

  it('exposes serialized HTML through the ref', () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello world</p>" />);

    expect(ref.current?.getHTML()).toBe('<p>hello world</p>');
  });

  it('reports document changes through onChange', () => {
    const ref = createRef<EditorHandle>();
    let latest = '';
    render(
      <Editor
        ref={ref}
        defaultContent="<p>hi</p>"
        onChange={(html) => {
          latest = html;
        }}
      />,
    );

    const view = ref.current!.view!;
    const tr = view.state.tr.insertText('!', view.state.doc.content.size - 1);
    view.dispatch(tr);

    expect(latest).toBe('<p>hi!</p>');
  });

  describe('history', () => {
    it('undoes and redoes document changes through the ref', () => {
      const ref = createRef<EditorHandle>();
      render(<Editor ref={ref} defaultContent="<p>hi</p>" />);

      const view = ref.current!.view!;
      act(() => {
        view.dispatch(view.state.tr.insertText('!', view.state.doc.content.size - 1));
      });
      expect(ref.current!.getHTML()).toBe('<p>hi!</p>');

      act(() => {
        expect(ref.current!.undo()).toBe(true);
      });
      expect(ref.current!.getHTML()).toBe('<p>hi</p>');

      act(() => {
        expect(ref.current!.redo()).toBe(true);
      });
      expect(ref.current!.getHTML()).toBe('<p>hi!</p>');
    });

    it('reports when there is nothing to undo', () => {
      const ref = createRef<EditorHandle>();
      render(<Editor ref={ref} defaultContent="<p>hi</p>" />);

      expect(ref.current!.undo()).toBe(false);
    });
  });
});
