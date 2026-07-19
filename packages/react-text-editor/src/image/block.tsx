import { Image as ImageIcon } from 'lucide-react';
import type { NodeView } from 'prosemirror-view';
import { type KeyboardEvent } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { cx } from '../cx.js';
import styles from './block.module.css';

/** The clickable "Add image" affordance shown inside an empty image block. */
export function AddImageBlock({ selected, onOpen }: { selected: boolean; onOpen: () => void }) {
  const activate = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen();
    }
  };
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Add image"
      className={cx(
        'pm-image-placeholder',
        styles.block,
        selected && 'pm-image-placeholder--selected',
        selected && styles.selected,
      )}
      onClick={onOpen}
      onKeyDown={activate}
    >
      <ImageIcon size={18} aria-hidden className={styles.icon} />
      <span>Add image</span>
    </div>
  );
}

/**
 * ProseMirror node view for `image_placeholder`. It mounts {@link AddImageBlock}
 * with its own React root (the editor DOM lives outside React's tree), and the
 * block's click calls `onOpen` to surface the embed popup.
 */
export class ImagePlaceholderView implements NodeView {
  readonly dom: HTMLElement;
  private readonly root: Root;
  private selected = false;

  constructor(private readonly onOpen: () => void) {
    this.dom = document.createElement('div');
    this.dom.setAttribute('data-image-placeholder', '');
    this.root = createRoot(this.dom);
    this.draw();
  }

  private draw(): void {
    this.root.render(<AddImageBlock selected={this.selected} onOpen={this.onOpen} />);
  }

  selectNode(): void {
    this.selected = true;
    this.draw();
  }

  deselectNode(): void {
    this.selected = false;
    this.draw();
  }

  // React owns the subtree; let it handle its own clicks/keys and don't let
  // ProseMirror try to read or rewrite the DOM the component renders.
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
