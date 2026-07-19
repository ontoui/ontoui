import { Calendar } from 'lucide-react';
import type { Node as ProseNode } from 'prosemirror-model';
import type { NodeView } from 'prosemirror-view';
import { type KeyboardEvent } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { cx } from '../cx.js';
import styles from './chip.module.css';
import { formatDate } from './spec.js';

/** The clickable date chip. Clicking (or Enter/Space) opens the picker popup. */
export function DateChip({
  value,
  selected,
  onOpen,
}: {
  value: string;
  selected: boolean;
  onOpen: () => void;
}) {
  const activate = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen();
    }
  };
  return (
    <span
      role="button"
      tabIndex={0}
      aria-label="Change date"
      className={cx(
        'pm-date-chip',
        styles.chip,
        selected && 'pm-date-chip--selected',
        selected && styles.selected,
      )}
      onClick={onOpen}
      onKeyDown={activate}
    >
      <Calendar size={13} aria-hidden className={styles.icon} />
      {formatDate(value)}
    </span>
  );
}

/**
 * ProseMirror node view for the inline `date` atom. Like the image placeholder
 * view, it mounts a React root into its own DOM (the editor lives outside
 * React's tree) and redraws on `update` when the chip's value changes.
 */
export class DateChipView implements NodeView {
  readonly dom: HTMLElement;
  private readonly root: Root;
  private node: ProseNode;
  private selected = false;

  constructor(
    node: ProseNode,
    private readonly onOpen: () => void,
  ) {
    this.node = node;
    this.dom = document.createElement('span');
    // A non-editable inline island: the caret skips over it instead of landing
    // inside the React-rendered chip.
    this.dom.contentEditable = 'false';
    this.root = createRoot(this.dom);
    this.draw();
  }

  private draw(): void {
    this.root.render(
      <DateChip
        value={this.node.attrs.value as string}
        selected={this.selected}
        onOpen={this.onOpen}
      />,
    );
  }

  update(node: ProseNode): boolean {
    if (node.type !== this.node.type) return false;
    this.node = node;
    this.draw();
    return true;
  }

  selectNode(): void {
    this.selected = true;
    this.draw();
  }

  deselectNode(): void {
    this.selected = false;
    this.draw();
  }

  // React owns the subtree; let it handle its own clicks/keys and keep
  // ProseMirror from reading or rewriting the DOM the component renders.
  stopEvent(): boolean {
    return true;
  }

  ignoreMutation(): boolean {
    return true;
  }

  destroy(): void {
    // React forbids unmounting a root synchronously from within a commit, and
    // ProseMirror may call this mid-update; defer to the next microtask.
    const root = this.root;
    queueMicrotask(() => root.unmount());
  }
}
