import type { Node as ProseNode, NodeType } from 'prosemirror-model';
import { TextSelection } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';

import { schema } from '../schema.js';

function requireNode(name: string): NodeType {
  const type = schema.nodes[name];
  if (!type) {
    throw new Error(`columns require a \`${name}\` node in the schema`);
  }
  return type;
}

const columnsType = requireNode('columns');
const columnType = requireNode('column');
const paragraphType = requireNode('paragraph');

/** A `columns` row of `count` empty columns, each holding an empty paragraph. */
function buildColumns(count: number): ProseNode {
  const columns = Array.from({ length: count }, () => columnType.createAndFill()!);
  return columnsType.create(null, columns);
}

/**
 * Slash-menu action: replace the `/` range with a fresh `count`-column layout
 * and drop the caret into the first column so the user can start typing. A
 * trailing paragraph is appended when the layout would otherwise be the last
 * block, giving the caret somewhere to land when it exits below — the same
 * pattern as the table and divider items.
 */
export function insertColumns(count: number) {
  return (view: EditorView, range: { from: number; to: number }): void => {
    const tr = view.state.tr.delete(range.from, range.to);
    const at = tr.selection.from;
    // `replaceSelectionWith` swaps the (usually empty) current block for the
    // layout, matching how the table/divider items convert the current line.
    tr.replaceSelectionWith(buildColumns(count));

    const after = tr.doc.resolve(tr.selection.to);
    if (!after.nodeAfter?.isTextblock) {
      tr.insert(after.pos, paragraphType.createAndFill()!);
    }

    // Find the layout we just inserted and put the caret in its first column.
    let columnsPos = -1;
    tr.doc.nodesBetween(Math.max(0, at - 1), tr.doc.content.size, (node, pos) => {
      if (columnsPos === -1 && node.type === columnsType) columnsPos = pos;
      return columnsPos === -1;
    });
    if (columnsPos >= 0) {
      // +1 enters the `columns` node, +1 more enters its first `column`.
      tr.setSelection(TextSelection.near(tr.doc.resolve(columnsPos + 2), 1));
    }
    view.dispatch(tr.scrollIntoView());
  };
}
