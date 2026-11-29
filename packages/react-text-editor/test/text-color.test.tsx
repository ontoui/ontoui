import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { Editor, type EditorHandle } from '../src/index.js';
import { focusAndSelect } from './helpers.js';

afterEach(cleanup);

/** Click the toolbar's "Text color" trigger and wait for its menu to open. */
async function openColorMenu() {
  fireEvent.click(await screen.findByTitle('Text color'));
  await screen.findByTitle('Default');
}

describe('floating toolbar — text color', () => {
  it('exposes a Text color control alongside the formatting buttons', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);

    focusAndSelect(ref.current!.view, 1, 6);

    await screen.findByTitle('Text color');
  });

  it('opens a menu with text + background swatches', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);
    focusAndSelect(ref.current!.view, 1, 6);

    await openColorMenu();

    // Foreground colors plus the matching "… background" highlights.
    expect(screen.getByTitle('Red')).toBeTruthy();
    expect(screen.getByTitle('Red background')).toBeTruthy();
    expect(screen.getByTitle('Default background')).toBeTruthy();
  });

  it('applies a foreground color to the selection', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);
    focusAndSelect(ref.current!.view, 1, 6);

    await openColorMenu();
    fireEvent.click(screen.getByTitle('Red'));

    expect(ref.current!.getHTML()).toBe(
      '<p><span style="color: rgb(212, 76, 71);">hello</span></p>',
    );
  });

  it('applies a background highlight to the selection', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);
    focusAndSelect(ref.current!.view, 1, 6);

    await openColorMenu();
    fireEvent.click(screen.getByTitle('Yellow background'));

    expect(ref.current!.getHTML()).toBe(
      '<p><span style="background-color: rgb(251, 243, 219);">hello</span></p>',
    );
  });

  it('stacks a foreground color and a background highlight', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);
    focusAndSelect(ref.current!.view, 1, 6);

    await openColorMenu();
    fireEvent.click(screen.getByTitle('Red'));

    fireEvent.click(await screen.findByTitle('Text color'));
    fireEvent.click(await screen.findByTitle('Blue background'));

    // Both marks survive the round trip through the schema.
    const html = ref.current!.getHTML();
    expect(html).toContain('color: rgb(212, 76, 71)');
    expect(html).toContain('background-color: rgb(231, 243, 248)');
  });

  it('replaces an existing color rather than nesting another', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);
    focusAndSelect(ref.current!.view, 1, 6);

    await openColorMenu();
    fireEvent.click(screen.getByTitle('Red'));
    fireEvent.click(await screen.findByTitle('Text color'));
    fireEvent.click(await screen.findByTitle('Green'));

    expect(ref.current!.getHTML()).toBe(
      '<p><span style="color: rgb(68, 131, 97);">hello</span></p>',
    );
  });

  it('ticks the active color and clears it with Default', async () => {
    const ref = createRef<EditorHandle>();
    render(
      <Editor
        ref={ref}
        defaultContent='<p><span style="color: rgb(212, 76, 71)">hello</span></p>'
      />,
    );
    focusAndSelect(ref.current!.view, 1, 6);

    await openColorMenu();
    expect(screen.getByTitle('Red').className).toContain('pm-color-menu__row--active');

    fireEvent.click(screen.getByTitle('Default'));
    expect(ref.current!.getHTML()).toBe('<p>hello</p>');
  });

  it('closes the menu on an outside click without losing the selection', async () => {
    const ref = createRef<EditorHandle>();
    render(<Editor ref={ref} defaultContent="<p>hello</p>" />);
    focusAndSelect(ref.current!.view, 1, 6);

    await openColorMenu();
    fireEvent.mouseDown(document.body);

    expect(screen.queryByTitle('Red')).toBeNull();
    // The toolbar (and thus the selection it reflects) is still there.
    expect(screen.getByTitle('Text color')).toBeTruthy();
  });
});
