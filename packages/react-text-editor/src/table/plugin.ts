import { Plugin } from 'prosemirror-state';
import { columnResizing, tableEditing } from 'prosemirror-tables';

import { TABLE_CELL_MIN_WIDTH } from './spec.js';
import { TableNodeView } from './view.js';

/** Registers the `table` node view (controls overlay + colgroup). */
function tableControlsPlugin(): Plugin {
  return new Plugin({
    props: {
      nodeViews: {
        table: (node, view, getPos) => new TableNodeView(node, view, getPos),
      },
    },
  });
}

/**
 * The plugins that make tables work, in load order:
 *
 * - `columnResizing` — drag a column border to resize it. `View: null` hands
 *   the table's node view to {@link tableControlsPlugin} instead of the
 *   library's default `TableView`, so our custom controls own the table DOM.
 * - `tableEditing` — cell selection (shift-click / drag across cells), arrow-key
 *   navigation, and the cross-cell delete/paste fixups. `allowTableNodeSelection`
 *   keeps a whole-table `NodeSelection` (e.g. from the block handle) intact;
 *   without it, the plugin rewrites such a selection into an all-cells
 *   `CellSelection`, so `Backspace`/`Delete` would empty the cells instead of
 *   removing the table.
 * - `tableControlsPlugin` — the node view that draws the hover controls.
 *
 * Pair with `keymap(tableKeymap())` (see `commands.ts`) for `Tab` cell hops.
 */
export function tablePlugins(): Plugin[] {
  return [
    columnResizing({ View: null, defaultCellMinWidth: TABLE_CELL_MIN_WIDTH }),
    tableEditing({ allowTableNodeSelection: true }),
    tableControlsPlugin(),
  ];
}
