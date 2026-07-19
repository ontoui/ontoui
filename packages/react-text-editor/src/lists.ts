import {
  chainCommands,
  createParagraphNear,
  liftEmptyBlock,
  newlineInCode,
  splitBlock,
} from 'prosemirror-commands';
import type { NodeType } from 'prosemirror-model';
import { liftListItem, sinkListItem, splitListItem } from 'prosemirror-schema-list';
import type { Command, EditorState } from 'prosemirror-state';

import { schema } from './schema.js';

function requireNode(name: string): NodeType {
  const type = schema.nodes[name];
  if (!type) {
    throw new Error(`list editing requires a \`${name}\` node in the schema`);
  }
  return type;
}

const listNodeTypes = new Set<NodeType>([requireNode('bullet_list'), requireNode('ordered_list')]);

/** How many list nodes wrap the selection (1 at top level, 2 once nested). */
function listDepth(state: EditorState): number {
  const { $from } = state.selection;
  let depth = 0;
  for (let d = $from.depth; d > 0; d--) {
    if (listNodeTypes.has($from.node(d).type)) depth += 1;
  }
  return depth;
}

/** `sinkListItem`, but refuses to nest deeper than `maxDepth` list levels. */
function sinkWithLimit(itemType: NodeType, maxDepth: number): Command {
  const sink = sinkListItem(itemType);
  return (state, dispatch, view) => {
    if (listDepth(state) >= maxDepth) return false;
    return sink(state, dispatch, view);
  };
}

/** The split behavior `baseKeymap` normally binds to Enter. */
const splitBlockChain: Command = chainCommands(
  newlineInCode,
  createParagraphNear,
  liftEmptyBlock,
  splitBlock,
);

/**
 * Enter/Shift-Enter behavior for lists.
 *
 * Inside a list, `Enter` splits the current list item, starting a new sibling
 * item (and exits the list from an empty item). `splitListItem` returns `false`
 * elsewhere, so `Enter` falls through to the default block split outside lists.
 *
 * `Shift-Enter` keeps the old `Enter` behavior — a soft break that stays inside
 * the current list item (or block).
 *
 * `Tab` indents the current item (nesting it under its previous sibling, up to
 * two levels), and `Shift-Tab` outdents it again.
 */
export function listKeymap(): Record<string, Command> {
  const listItem = requireNode('list_item');
  return {
    Enter: splitListItem(listItem),
    'Shift-Enter': splitBlockChain,
    Tab: sinkWithLimit(listItem, 2),
    'Shift-Tab': liftListItem(listItem),
  };
}
