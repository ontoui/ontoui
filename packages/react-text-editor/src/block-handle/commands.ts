import { NodeSelection } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';

/**
 * Select the top-level block whose start sits at `blockPos` as a
 * {@link NodeSelection} — the handle-click gesture. `blockPos` must be a
 * position *before* a node (a direct child of the document); positions inside a
 * block won't resolve to a node and are ignored.
 *
 * This is the handle's analogue of the table grip's `selectRow`: rather than go
 * through `prosemirror-menu`'s `selectParentNodeItem` (a menubar item that
 * walks up from the caret), the handle already knows the exact block under it,
 * so it selects that node directly. Returns `true` if a node was selected.
 */
export function selectBlock(view: EditorView, blockPos: number): boolean {
  const node = view.state.doc.nodeAt(blockPos);
  if (!node) return false;
  view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, blockPos)));
  view.focus();
  return true;
}

/**
 * Insert a copy of the block at `blockPos` directly below it, then select the
 * copy. The operated block is at the click point, already in view, so this
 * skips `scrollIntoView`.
 */
export function duplicateBlock(view: EditorView, blockPos: number): boolean {
  const node = view.state.doc.nodeAt(blockPos);
  if (!node) return false;
  const insertAt = blockPos + node.nodeSize;
  const tr = view.state.tr.insert(insertAt, node);
  if (NodeSelection.isSelectable(node)) {
    tr.setSelection(NodeSelection.create(tr.doc, insertAt));
  }
  view.dispatch(tr);
  view.focus();
  return true;
}

/**
 * Delete the block at `blockPos`. When it's the only top-level block, replace it
 * with an empty paragraph instead, so the document never becomes empty (and thus
 * invalid) — the same guard the table's `removeTable` uses.
 */
export function deleteBlock(view: EditorView, blockPos: number): boolean {
  const node = view.state.doc.nodeAt(blockPos);
  if (!node) return false;
  const $pos = view.state.doc.resolve(blockPos);
  const end = blockPos + node.nodeSize;
  const paragraph = view.state.schema.nodes.paragraph;
  const tr =
    $pos.parent.childCount === 1 && paragraph
      ? view.state.tr.replaceWith(blockPos, end, paragraph.createAndFill()!)
      : view.state.tr.delete(blockPos, end);
  view.dispatch(tr);
  view.focus();
  return true;
}
