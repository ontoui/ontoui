import { toggleMark } from 'prosemirror-commands';
import type { MarkType } from 'prosemirror-model';
import type { Command, EditorState } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';

import { schema } from '../schema.js';

/** The foreground-color mark the "Text color" control writes. */
export const TEXT_COLOR_MARK: MarkType = requireMark('textColor');
/** The background-highlight mark the "Text color" control writes. */
export const BACKGROUND_COLOR_MARK: MarkType = requireMark('backgroundColor');
/** The `link` mark the "Link" control writes. */
export const LINK_MARK: MarkType = requireMark('link');

function requireMark(name: string): MarkType {
  const mark = schema.marks[name];
  if (!mark) {
    throw new Error(`floating toolbar requires a \`${name}\` mark in the schema`);
  }
  return mark;
}

/** A single button in the floating toolbar. */
export interface ToolbarItem {
  /** Accessible name, e.g. `"Bold"`. */
  name: string;
  /** Short glyph shown on the button. */
  label: string;
  /** Human-readable keyboard shortcut, shown in the tooltip. */
  shortcut: string;
  /** The mark this button toggles. */
  mark: MarkType;
}

export const TOOLBAR_ITEMS: ToolbarItem[] = [
  { name: 'Bold', label: 'B', shortcut: '⌘B', mark: requireMark('strong') },
  { name: 'Italic', label: 'I', shortcut: '⌘I', mark: requireMark('em') },
  {
    name: 'Underline',
    label: 'U',
    shortcut: '⌘U',
    mark: requireMark('underline'),
  },
  {
    name: 'Strikethrough',
    label: 'S',
    shortcut: '⌘⇧S',
    mark: requireMark('strikethrough'),
  },
];

/** Whether `mark` covers the whole selection (or is queued via stored marks). */
export function isMarkActive(state: EditorState, mark: MarkType): boolean {
  const { from, $from, to, empty } = state.selection;
  if (empty) {
    return !!mark.isInSet(state.storedMarks ?? $from.marks());
  }
  return state.doc.rangeHasMark(from, to, mark);
}

/** Toggle a mark across the selection and keep focus in the editor. */
export function toggleToolbarMark(view: EditorView, mark: MarkType): void {
  toggleMark(mark)(view.state, view.dispatch);
  view.focus();
}

/**
 * The color currently applied by `markType` across the selection, or `null` if
 * none is. Reads the first inline color in range (it shows
 * the selection's leading color rather than insisting it's uniform).
 */
export function activeColor(state: EditorState, markType: MarkType): string | null {
  const { from, to, empty, $from } = state.selection;
  if (empty) {
    const mark = markType.isInSet(state.storedMarks ?? $from.marks());
    return mark ? (mark.attrs.color as string) : null;
  }
  let color: string | null = null;
  state.doc.nodesBetween(from, to, (node) => {
    if (color || !node.isInline) return;
    const mark = markType.isInSet(node.marks);
    if (mark) color = mark.attrs.color as string;
  });
  return color;
}

/**
 * Set `markType` to `color` over the selection, replacing any existing color of
 * that kind; a `null` color clears it. Keeps focus in the editor. With an empty
 * selection it queues the change as a stored mark for the next typed text.
 */
export function applyColor(view: EditorView, markType: MarkType, color: string | null): void {
  const { state } = view;
  const { from, to, empty } = state.selection;
  if (empty) {
    view.dispatch(
      color
        ? state.tr.addStoredMark(markType.create({ color }))
        : state.tr.removeStoredMark(markType),
    );
    view.focus();
    return;
  }
  let tr = state.tr.removeMark(from, to, markType);
  if (color) tr = tr.addMark(from, to, markType.create({ color }));
  view.dispatch(tr);
  view.focus();
}

/**
 * The URL of the link covering the selection, or `null` if none is. Reads the
 * first link in range, mirroring {@link activeColor}'s leading-value behavior.
 */
export function activeLink(state: EditorState): string | null {
  const { from, to, empty, $from } = state.selection;
  if (empty) {
    const mark = LINK_MARK.isInSet(state.storedMarks ?? $from.marks());
    return mark ? (mark.attrs.href as string) : null;
  }
  let href: string | null = null;
  state.doc.nodesBetween(from, to, (node) => {
    if (href || !node.isInline) return;
    const mark = LINK_MARK.isInSet(node.marks);
    if (mark) href = mark.attrs.href as string;
  });
  return href;
}

/**
 * Set the `link` mark to `href` over `[from, to]`, replacing any existing link
 * in range; an empty or `null` href just clears it. Keeps focus in the editor.
 * The range is passed explicitly because the popup that drives this blurs the
 * editor while it's open.
 */
export function applyLink(view: EditorView, from: number, to: number, href: string | null): void {
  if (from === to) return;
  let tr = view.state.tr.removeMark(from, to, LINK_MARK);
  if (href) tr = tr.addMark(from, to, LINK_MARK.create({ href }));
  view.dispatch(tr);
  view.focus();
}

/**
 * The range and URL of the `link` mark covering `pos`, or `null` if there's no
 * link there. Walks out to the whole contiguous run that shares the same mark,
 * so the entire link is returned no matter where inside it `pos` falls. This is
 * the standard "mark range" expansion (cf. tiptap's `getMarkRange`).
 */
export function linkRangeAt(
  state: EditorState,
  pos: number,
): { from: number; to: number; href: string } | null {
  const $pos = state.doc.resolve(pos);
  const start = $pos.parent.childAfter($pos.parentOffset);
  const mark = start.node && LINK_MARK.isInSet(start.node.marks);
  if (!start.node || !mark) return null;
  let startIndex = $pos.index();
  let from = $pos.start() + start.offset;
  let endIndex = startIndex + 1;
  let to = from + start.node.nodeSize;
  while (startIndex > 0 && mark.isInSet($pos.parent.child(startIndex - 1).marks)) {
    startIndex -= 1;
    from -= $pos.parent.child(startIndex).nodeSize;
  }
  while (endIndex < $pos.parent.childCount && mark.isInSet($pos.parent.child(endIndex).marks)) {
    to += $pos.parent.child(endIndex).nodeSize;
    endIndex += 1;
  }
  return { from, to, href: mark.attrs.href as string };
}

/** Keyboard shortcuts for the toolbar marks. */
export function marksKeymap(): Record<string, Command> {
  return {
    'Mod-b': toggleMark(requireMark('strong')),
    'Mod-i': toggleMark(requireMark('em')),
    'Mod-u': toggleMark(requireMark('underline')),
    'Mod-Shift-s': toggleMark(requireMark('strikethrough')),
  };
}
