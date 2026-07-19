import { Plugin } from 'prosemirror-state';
import { Decoration, DecorationSet } from 'prosemirror-view';

/**
 * Shows `text` as a faint hint inside the empty paragraph that holds the caret —
 * the "Press '/' for commands" affordance.
 *
 * The hint is a widget decoration with inline styles, so it renders without any
 * host CSS and never appears in the serialized document. It follows the caret:
 * only the current empty paragraph shows it, not every blank line.
 */
export function placeholderPlugin(text: string): Plugin {
  return new Plugin({
    props: {
      decorations(state) {
        const { selection } = state;
        // Only a collapsed caret sitting in an otherwise-empty paragraph.
        if (!selection.empty) return null;
        const { $from } = selection;
        const parent = $from.parent;
        if (parent.type.name !== 'paragraph' || parent.content.size > 0) {
          return null;
        }
        // Skip list items (the bullet/number marker is affordance enough) and
        // table cells (the grid is the affordance, and the hint would crowd a
        // small cell), leaving those empty.
        for (let d = $from.depth; d > 0; d--) {
          const name = $from.node(d).type.name;
          if (name === 'list_item' || name === 'table_cell' || name === 'table_header') {
            return null;
          }
        }
        const widget = Decoration.widget(selection.from, renderHint(text), {
          side: 1,
          // Reuse the same DOM node across updates so the caret isn't disturbed.
          key: 'placeholder',
        });
        return DecorationSet.create(state.doc, [widget]);
      },
    },
  });
}

/** Build the placeholder element. Floated + zero-height so it never takes layout. */
function renderHint(text: string) {
  return () => {
    const span = document.createElement('span');
    span.textContent = text;
    span.setAttribute('aria-hidden', 'true');
    span.style.cssText =
      'float: left; height: 0; color: #aaa; pointer-events: none; user-select: none; white-space: nowrap;';
    return span;
  };
}
