import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { NodeSelection } from 'prosemirror-state';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';

afterEach(cleanup);

/** The `<p>` element whose text is `needle`, within a rendered editor. */
function paragraph(container: HTMLElement, needle: string): HTMLElement {
  const match = Array.from(container.querySelectorAll<HTMLElement>('.ProseMirror p')).find(
    (p) => p.textContent === needle,
  );
  if (!match) throw new Error(`no <p> with text "${needle}"`);
  return match;
}

describe('block handle', () => {
  it('renders a drag grip in the gutter', () => {
    const { container } = render(<Editor defaultContent="<p>hello</p>" />);

    const handle = container.querySelector('.pm-block-handle');
    expect(handle).not.toBeNull();
    expect(handle?.getAttribute('draggable')).toBe('true');
  });

  it('can be turned off', () => {
    const { container } = render(<Editor defaultContent="<p>hello</p>" blockHandle={false} />);

    expect(container.querySelector('.pm-block-handle')).toBeNull();
  });

  it('reveals the grip for the hovered block', () => {
    const { container } = render(<Editor defaultContent="<p>one</p><p>two</p>" />);
    const handle = container.querySelector<HTMLElement>('.pm-block-handle')!;
    expect(handle.style.opacity).toBe('0');

    fireEvent.mouseMove(paragraph(container, 'two'));

    expect(handle.style.opacity).toBe('1');
  });

  it('reveals the grip when the pointer enters over the gutter', () => {
    const { container } = render(<Editor defaultContent="<p>one</p><p>two</p>" />);
    const handle = container.querySelector<HTMLElement>('.pm-block-handle')!;
    const surface = container.querySelector<HTMLElement>('.ProseMirror')!;
    expect(handle.style.opacity).toBe('0');

    // The gutter is the surface's left padding, so the target is the surface
    // itself, not a block — the grip must still appear (entering left-to-right).
    fireEvent.mouseMove(surface);

    expect(handle.style.opacity).toBe('1');
  });

  it('selects the hovered block on click', () => {
    const ref = createRef<EditorHandle>();
    const { container } = render(<Editor ref={ref} defaultContent="<p>one</p><p>two</p>" />);
    const handle = container.querySelector<HTMLElement>('.pm-block-handle')!;

    fireEvent.mouseMove(paragraph(container, 'two'));
    act(() => {
      fireEvent.click(handle);
    });

    const { selection } = ref.current!.view!.state;
    expect(selection instanceof NodeSelection).toBe(true);
    expect((selection as NodeSelection).node.textContent).toBe('two');
  });

  /** Hover the named block and click its grip to open the action menu. */
  function openMenu(container: HTMLElement, text: string): void {
    const handle = container.querySelector<HTMLElement>('.pm-block-handle')!;
    fireEvent.mouseMove(paragraph(container, text));
    act(() => {
      fireEvent.click(handle);
    });
  }

  it('opens a Duplicate / Delete menu on click', () => {
    const { container } = render(<Editor defaultContent="<p>one</p><p>two</p>" />);

    openMenu(container, 'two');

    expect(screen.getByRole('button', { name: 'Duplicate' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeTruthy();
  });

  it('duplicates the block below itself', () => {
    const ref = createRef<EditorHandle>();
    const { container } = render(<Editor ref={ref} defaultContent="<p>one</p><p>two</p>" />);

    openMenu(container, 'two');
    act(() => {
      fireEvent.pointerDown(screen.getByRole('button', { name: 'Duplicate' }));
    });

    expect(ref.current!.getHTML()).toBe('<p>one</p><p>two</p><p>two</p>');
    // The menu closes after acting.
    expect(screen.queryByRole('button', { name: 'Duplicate' })).toBeNull();
  });

  it('deletes the block', () => {
    const ref = createRef<EditorHandle>();
    const { container } = render(<Editor ref={ref} defaultContent="<p>one</p><p>two</p>" />);

    openMenu(container, 'two');
    act(() => {
      fireEvent.pointerDown(screen.getByRole('button', { name: 'Delete' }));
    });

    expect(ref.current!.getHTML()).toBe('<p>one</p>');
  });

  it('replaces the only block with an empty paragraph on delete', () => {
    const ref = createRef<EditorHandle>();
    const { container } = render(<Editor ref={ref} defaultContent="<p>solo</p>" />);

    openMenu(container, 'solo');
    act(() => {
      fireEvent.pointerDown(screen.getByRole('button', { name: 'Delete' }));
    });

    expect(ref.current!.getHTML()).toBe('<p></p>');
  });

  it('covers the editor with a backdrop while the menu is open', () => {
    const { container } = render(<Editor defaultContent="<p>one</p><p>two</p>" />);
    expect(container.querySelector('.pm-block-menu-backdrop')).toBeNull();

    openMenu(container, 'two');

    expect(container.querySelector('.pm-block-menu-backdrop')).not.toBeNull();
  });

  it('stages dismissal: a click on the backdrop closes the menu but keeps the block selected', () => {
    const ref = createRef<EditorHandle>();
    const { container } = render(<Editor ref={ref} defaultContent="<p>one</p><p>two</p>" />);

    openMenu(container, 'two');
    expect(screen.queryByRole('button', { name: 'Duplicate' })).not.toBeNull();
    // The block is selected — its halo is on.
    expect(container.querySelector('.pm-selection-halo')).not.toBeNull();

    // The backdrop over the editor absorbs the first click: it dismisses the
    // menu...
    const backdrop = container.querySelector<HTMLElement>('.pm-block-menu-backdrop')!;
    act(() => {
      fireEvent.mouseDown(backdrop);
    });

    // ...but the block stays selected (halo persists), rather than being lost to
    // the same click that closed the menu. A later click would deselect it.
    expect(screen.queryByRole('button', { name: 'Duplicate' })).toBeNull();
    expect(container.querySelector('.pm-block-menu-backdrop')).toBeNull();
    expect(ref.current!.view!.state.selection instanceof NodeSelection).toBe(true);
    expect(container.querySelector('.pm-selection-halo')).not.toBeNull();
  });

  it('closes the menu on Escape', () => {
    const { container } = render(<Editor defaultContent="<p>one</p><p>two</p>" />);

    openMenu(container, 'two');
    expect(screen.queryByRole('button', { name: 'Duplicate' })).not.toBeNull();

    act(() => {
      fireEvent.keyDown(document.body, { key: 'Escape' });
    });

    expect(screen.queryByRole('button', { name: 'Duplicate' })).toBeNull();
  });

  it('stages Escape: first closes the menu, second deselects the block', () => {
    const ref = createRef<EditorHandle>();
    const { container } = render(<Editor ref={ref} defaultContent="<p>one</p><p>two</p>" />);
    const view = ref.current!.view!;

    openMenu(container, 'two');

    // First Escape: menu closes, block stays selected (halo persists).
    act(() => {
      fireEvent.keyDown(document.body, { key: 'Escape' });
    });
    expect(screen.queryByRole('button', { name: 'Duplicate' })).toBeNull();
    expect(view.state.selection instanceof NodeSelection).toBe(true);
    expect(container.querySelector('.pm-selection-halo')).not.toBeNull();

    // Second Escape: block deselects, halo gone.
    act(() => {
      fireEvent.keyDown(view.dom, { key: 'Escape' });
    });
    expect(view.state.selection instanceof NodeSelection).toBe(false);
    expect(container.querySelector('.pm-selection-halo')).toBeNull();
  });

  it('deletes a node-selected table entirely, not just its cells', () => {
    const ref = createRef<EditorHandle>();
    const { container } = render(
      <Editor
        ref={ref}
        defaultContent="<p>before</p><table><tbody><tr><td><p>a</p></td><td><p>b</p></td></tr></tbody></table>"
      />,
    );
    const view = ref.current!.view!;
    const handle = container.querySelector<HTMLElement>('.pm-block-handle')!;
    const tableDom = container.querySelector<HTMLElement>('.pm-table')!;

    // Select the table as a block, then delete it.
    fireEvent.mouseMove(tableDom);
    act(() => {
      fireEvent.click(handle);
    });
    // The table-editing plugin must not normalize this into an all-cells
    // CellSelection, or a delete would only clear the cells.
    expect(view.state.selection instanceof NodeSelection).toBe(true);

    // Delete the selection directly — the real Backspace command appends
    // `scrollIntoView`, which needs layout jsdom doesn't provide.
    act(() => {
      view.dispatch(view.state.tr.deleteSelection());
    });

    expect(ref.current!.getHTML()).not.toContain('<table');
    expect(ref.current!.getHTML()).toContain('before');
  });

  it('arms a move-drag of the hovered block', () => {
    const ref = createRef<EditorHandle>();
    const { container } = render(<Editor ref={ref} defaultContent="<p>one</p><p>two</p>" />);
    const handle = container.querySelector<HTMLElement>('.pm-block-handle')!;
    // jsdom lacks DataTransfer; a stub is enough to exercise the drag setup.
    const dataTransfer = {
      effectAllowed: '',
      clearData: () => {},
      setData: () => {},
      setDragImage: () => {},
    };

    fireEvent.mouseMove(paragraph(container, 'two'));
    act(() => {
      fireEvent.dragStart(handle, { dataTransfer });
    });

    const view = ref.current!.view!;
    expect(view.dragging?.move).toBe(true);
    expect(view.dragging?.slice.content.firstChild?.textContent).toBe('two');
    expect(view.state.selection instanceof NodeSelection).toBe(true);
  });
});
