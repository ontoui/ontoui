import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);

/** Document position of the first `columns` node, or -1. */
function columnsPos(view: EditorHandle['view']): number {
  let pos = -1;
  view!.state.doc.descendants((node, p) => {
    if (pos === -1 && node.type.name === 'columns') pos = p;
    return pos === -1;
  });
  return pos;
}

/** Number of `column` children in the first `columns` node. */
function columnCount(view: EditorHandle['view']): number {
  const node = view!.state.doc.nodeAt(columnsPos(view));
  return node!.childCount;
}

/** Insert a column layout via the slash menu and return the live handle. */
async function insertViaSlash(label: string): Promise<EditorHandle> {
  const ref = createRef<EditorHandle>();
  render(<Editor ref={ref} defaultContent="<p></p>" />);
  const view = ref.current!.view!;
  act(() => {
    view.dispatch(view.state.tr.insertText('/'));
  });
  fireEvent.click(await screen.findByText(label));
  return ref.current!;
}

describe('columns', () => {
  it('lists 2/3/4 column items in the slash menu', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/'));
    });

    expect(await screen.findByText('2 columns')).toBeTruthy();
    expect(screen.getByText('3 columns')).toBeTruthy();
    expect(screen.getByText('4 columns')).toBeTruthy();
  });

  it.each([
    ['2 columns', 2],
    ['3 columns', 3],
    ['4 columns', 4],
  ])('inserts %s from the slash menu', async (label, count) => {
    const handle = await insertViaSlash(label);
    expect(columnCount(handle.view)).toBe(count);
    const html = handle.getHTML();
    expect(html).toContain('<div class="pm-columns">');
    expect((html.match(/class="pm-column"/g) ?? []).length).toBe(count);
  });

  it('drops the caret into the first column', async () => {
    const handle = await insertViaSlash('3 columns');
    const { $from } = handle.view!.state.selection;
    // Caret sits in a paragraph nested inside the first column inside `columns`.
    expect($from.parent.type.name).toBe('paragraph');
    expect($from.node($from.depth - 1).type.name).toBe('column');
    expect($from.node($from.depth - 2).type.name).toBe('columns');
  });

  it('filters to the column items when typing `/columns`', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p></p>" />);
    const view = ref.current!.view!;
    act(() => {
      view.dispatch(view.state.tr.insertText('/columns'));
    });

    expect(await screen.findByText('2 columns')).toBeTruthy();
    expect(screen.getByText('4 columns')).toBeTruthy();
    // A non-matching item is filtered out.
    expect(screen.queryByText('Heading 1')).toBeNull();
  });

  it('round-trips a column layout through defaultContent', () => {
    const ref = createRef<EditorHandle>();
    const content =
      '<div class="pm-columns">' +
      '<div class="pm-column"><p>left</p></div>' +
      '<div class="pm-column"><p>right</p></div>' +
      '</div>';
    render(<Editor ref={ref} defaultContent={content} />);

    expect(columnCount(ref.current!.view)).toBe(2);
    const html = ref.current!.getHTML();
    expect(html).toContain('<p>left</p>');
    expect(html).toContain('<p>right</p>');
  });
});
