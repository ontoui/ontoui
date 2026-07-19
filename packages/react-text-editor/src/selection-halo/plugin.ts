import { NodeSelection, Plugin } from 'prosemirror-state';
import { Decoration, DecorationSet } from 'prosemirror-view';

/**
 * Draws the "selection halo" over a whole-block selection. When the
 * selection is a `NodeSelection` — what the block handle sets on click/drag, and
 * what selecting a leaf like an image or divider produces — it tags that block
 * with a `pm-selection-halo` node decoration. The halo box itself is a CSS
 * `::after` on that class (app styling, like the table/handle chrome), so it
 * lives *inside* the editor's scroll container and tracks the content with zero
 * lag — unlike an overlay pinned to viewport coordinates, which repositions a
 * frame behind the scroll.
 *
 * This replaces ProseMirror's default `.ProseMirror-selectednode` outline; the
 * app CSS drops that outline in the halo's favor.
 */
export function selectionHaloPlugin(): Plugin {
  return new Plugin({
    props: {
      decorations(state) {
        const { selection } = state;
        if (!(selection instanceof NodeSelection)) return null;
        return DecorationSet.create(state.doc, [
          Decoration.node(selection.from, selection.to, {
            class: 'pm-selection-halo',
          }),
        ]);
      },
    },
  });
}
