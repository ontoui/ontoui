import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  appendColumn,
  appendRow,
  deleteColumnAt,
  deleteRowAt,
  insertRow,
  selectColumn,
  selectRow,
  toggleHeaderColumnFor,
  toggleHeaderRowFor,
} from '../src/table/commands.js';
import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);
afterEach(() => vi.restoreAllMocks());

/** Colwidth attr of every cell in the first table, row-major. */
function colwidths(view: EditorHandle['view']): unknown[] {
  const table = view!.state.doc.nodeAt(tablePos(view))!;
  const out: unknown[] = [];
  table.forEach((row) => row.forEach((cell) => out.push(cell.attrs.colwidth)));
  return out;
}

/** Document position of the first table node, or -1. */
function tablePos(view: EditorHandle['view']): number {
  let pos = -1;
  view!.state.doc.descendants((node, p) => {
    if (pos === -1 && node.type.name === 'table') pos = p;
    return pos === -1;
  });
  return pos;
}

/** [rows, cols] of the first table. */
function size(view: EditorHandle['view']): [number, number] {
  const table = view!.state.doc.nodeAt(tablePos(view));
  return [table!.childCount, table!.firstChild!.childCount];
}

/** Insert a fresh table via the slash menu and return the live handle. */
async function insertViaSlash(): Promise<EditorHandle> {
  const ref = createRef<EditorHandle>();
  render(<Editor ref={ref} defaultContent="<p></p>" />);
  const view = ref.current!.view!;
  act(() => {
    view.dispatch(view.state.tr.insertText('/table'));
  });
  fireEvent.click(await screen.findByText('Table'));
  return ref.current!;
}

describe('table', () => {
  it('inserts a 3×3 table from the slash menu', async () => {
    const handle = await insertViaSlash();
    expect(size(handle.view)).toEqual([3, 3]);
    // 3 rows of 3 plain cells, each holding an empty paragraph.
    expect(handle.getHTML()).toContain('<table>');
    expect((handle.getHTML().match(/<tr>/g) ?? []).length).toBe(3);
    expect((handle.getHTML().match(/<td/g) ?? []).length).toBe(9);
  });

  it('gives a width-less loaded table fixed colwidths without firing onChange', async () => {
    // jsdom reports zero-size boxes; give table cells a real width so the node
    // view's normalization has something to measure.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const w = this.tagName === 'TD' || this.tagName === 'TH' ? 150 : 0;
      return { width: w, height: 0, top: 0, left: 0, right: w, bottom: 0, x: 0, y: 0, toJSON() {} };
    });

    const onChange = vi.fn();
    const ref = createRef<EditorHandle>();
    // A table loaded from HTML with no `data-colwidth` → cells start null.
    render(
      <Editor
        ref={ref}
        onChange={onChange}
        defaultContent="<table><tbody><tr><td><p>a</p></td><td><p>b</p></td></tr></tbody></table>"
      />,
    );
    expect(colwidths(ref.current!.view)).toEqual([null, null]);

    // The node view measures the rendered columns and stamps fixed widths.
    await waitFor(() => expect(colwidths(ref.current!.view)).toEqual([[150], [150]]));
    // Normalization is an internal fixup, not an edit — no onChange for it.
    expect(onChange).not.toHaveBeenCalled();
  });

  it('drops the caret into the first cell', async () => {
    const handle = await insertViaSlash();
    const { $from } = handle.view!.state.selection;
    expect($from.parent.type.name).toBe('paragraph');
    // Some ancestor is a table cell.
    let inCell = false;
    for (let d = $from.depth; d > 0; d--) {
      if ($from.node(d).type.name === 'table_cell') inCell = true;
    }
    expect(inCell).toBe(true);
  });

  it('round-trips through getHTML / defaultContent', async () => {
    const handle = await insertViaSlash();
    const html = handle.getHTML();
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent={html} />);
    expect(size(ref.current!.view)).toEqual([3, 3]);
  });

  it('appends and inserts rows and columns', async () => {
    const handle = await insertViaSlash();
    const view = handle.view!;

    act(() => appendRow(view, tablePos(view)));
    expect(size(view)).toEqual([4, 3]);

    act(() => appendColumn(view, tablePos(view)));
    expect(size(view)).toEqual([4, 4]);

    // Insert a row above the first one.
    act(() => insertRow(view, tablePos(view), 0));
    expect(size(view)).toEqual([5, 4]);
  });

  it('deletes rows and columns', async () => {
    const handle = await insertViaSlash();
    const view = handle.view!;

    act(() => deleteRowAt(view, tablePos(view), 1));
    expect(size(view)).toEqual([2, 3]);

    act(() => deleteColumnAt(view, tablePos(view), 0));
    expect(size(view)).toEqual([2, 2]);
  });

  it('removes the whole table when the last row is deleted', async () => {
    const handle = await insertViaSlash();
    const view = handle.view!;

    act(() => deleteRowAt(view, tablePos(view), 0));
    act(() => deleteRowAt(view, tablePos(view), 0));
    act(() => deleteRowAt(view, tablePos(view), 0));

    expect(tablePos(view)).toBe(-1);
    expect(handle.getHTML()).not.toContain('<table>');
  });

  it('selects a whole row / column as a cell selection', async () => {
    const handle = await insertViaSlash();
    const view = handle.view!;

    act(() => selectRow(view, tablePos(view), 1));
    expect(view.state.selection.constructor.name).toBe('CellSelection');

    act(() => selectColumn(view, tablePos(view), 2));
    expect(view.state.selection.constructor.name).toBe('CellSelection');
  });

  it('toggles a header row and header column', async () => {
    const handle = await insertViaSlash();
    const view = handle.view!;

    act(() => toggleHeaderRowFor(view, tablePos(view)));
    expect(handle.getHTML()).toContain('<th');

    act(() => toggleHeaderColumnFor(view, tablePos(view)));
    // First column of every row is now a header too.
    const table = view.state.doc.nodeAt(tablePos(view))!;
    expect(table.child(1).firstChild!.type.name).toBe('table_header');
  });

  it('hops between cells on Tab', async () => {
    const handle = await insertViaSlash();
    const view = handle.view!;
    const start = view.state.selection.from;

    act(() => {
      fireEvent.keyDown(view.dom, { key: 'Tab' });
    });

    // The caret moved forward into the next cell.
    expect(view.state.selection.from).toBeGreaterThan(start);
  });
});
