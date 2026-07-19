import type { NodeView } from 'prosemirror-view';
import { type KeyboardEvent } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import type { EditorIcon } from '../brand-icons.js';
import { cx } from '../cx.js';
import styles from './block.module.css';

/** Per-provider labelling/styling for the shared placeholder block. */
export interface EmbedBlockConfig {
  /** Text shown next to the icon, e.g. "Add YouTube video". */
  label: string;
  /** Icon component rendered inside the block: a Lucide glyph or brand mark. */
  icon: EditorIcon;
  /** Data attribute marking the placeholder div, e.g. "data-youtube-placeholder". */
  dataAttr: string;
  /** Class prefix used for the block's CSS hooks, e.g. "pm-youtube". */
  className: string;
}

/** The clickable "Add …" affordance shown inside an empty embed block. */
export function AddEmbedBlock({
  config,
  selected,
  onOpen,
}: {
  config: EmbedBlockConfig;
  selected: boolean;
  onOpen: () => void;
}) {
  const Icon = config.icon;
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
      aria-label={config.label}
      className={cx(
        `${config.className}-placeholder`,
        styles.block,
        selected && `${config.className}-placeholder--selected`,
        selected && styles.selected,
      )}
      onClick={onOpen}
      onKeyDown={activate}
    >
      <Icon size={18} aria-hidden className={styles.icon} />
      <span>{config.label}</span>
    </div>
  );
}

/**
 * ProseMirror node view for an embed placeholder. It mounts {@link AddEmbedBlock}
 * with its own React root (the editor DOM lives outside React's tree), and the
 * block's click calls `onOpen` to surface the embed popup.
 */
export class EmbedPlaceholderView implements NodeView {
  readonly dom: HTMLElement;
  private readonly root: Root;
  private selected = false;

  constructor(
    private readonly config: EmbedBlockConfig,
    private readonly onOpen: () => void,
  ) {
    this.dom = document.createElement('div');
    this.dom.setAttribute(config.dataAttr, '');
    this.root = createRoot(this.dom);
    this.draw();
  }

  private draw(): void {
    this.root.render(
      <AddEmbedBlock config={this.config} selected={this.selected} onOpen={this.onOpen} />,
    );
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
