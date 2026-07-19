import type { NodeType } from 'prosemirror-model';
import { NodeSelection, type Transaction } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';

/**
 * Shared slash-menu insertion for the media "Add X" blocks (image, file, video,
 * and the YouTube/Vimeo/Loom embeds): replace the `/` range with a freshly
 * created `placeholderType` atom block, node-select it so its embed popup can
 * open straight away, and append a trailing paragraph when the block would
 * otherwise be the last one — giving the caret somewhere to land after the
 * embed. Returns the prepared transaction (selection set, not yet dispatched)
 * and the placeholder's position; callers attach their own popup `meta` before
 * dispatching.
 *
 * The placeholder's position is read back from the insertion step rather than
 * from the resulting selection: `replaceSelectionWith` pushes the selection
 * *past* the inserted node, and when a block follows it lands the caret inside
 * that next block instead of on the placeholder — so trusting the selection
 * would node-select the wrong place (and throw when that block is an empty
 * paragraph, whose `nodeAfter` is null).
 */
export function insertMediaPlaceholder(
  view: EditorView,
  range: { from: number; to: number },
  placeholderType: NodeType,
  paragraphType: NodeType,
): { tr: Transaction; pos: number } {
  const tr = view.state.tr.delete(range.from, range.to);
  const node = placeholderType.create();
  tr.replaceSelectionWith(node);

  // `end` is the position just after the inserted placeholder, taken from the
  // first range of the insertion step's map (mirroring how ProseMirror itself
  // locates the insertion end in `selectionToInsertionEnd`). `replaceSelectionWith`
  // always produces at least one step, so the last map is present.
  const lastMap = tr.mapping.maps[tr.mapping.maps.length - 1]!;
  let end = 0;
  lastMap.forEach((_from, _to, _newFrom, newTo) => {
    if (!end) end = newTo;
  });
  const pos = end - node.nodeSize;

  const after = tr.doc.resolve(end);
  if (!after.nodeAfter?.isTextblock) {
    tr.insert(end, paragraphType.createAndFill()!);
  }
  tr.setSelection(NodeSelection.create(tr.doc, pos));
  return { tr, pos };
}
