import type { NodeType } from 'prosemirror-model';
import { NodeSelection, Plugin, PluginKey, type EditorState } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';

import { insertMediaPlaceholder } from '../media-placeholder.js';
import { schema } from '../schema.js';
import { EmbedPlaceholderView, type EmbedBlockConfig } from './block.js';

/** Which placeholder's embed popup is open, mirrored into React for rendering. */
export interface EmbedPopupState {
  /** Document position of the open placeholder. */
  pos: number;
}

type Meta = { type: 'open'; pos: number } | { type: 'close' };

/** Per-provider wiring for the shared embed module. */
export interface EmbedModuleConfig {
  /** Schema node name for the player, e.g. "youtube". */
  nodeName: string;
  /** Schema node name for the placeholder, e.g. "youtube_placeholder". */
  placeholderName: string;
  /** Unique `PluginKey` name, e.g. "youtubePlaceholder". */
  keyName: string;
  /** Labelling/styling for the placeholder block. */
  block: EmbedBlockConfig;
  /** Normalize a pasted link to an embeddable iframe `src`. */
  normalizeUrl: (url: string) => string;
}

/** Everything a provider (YouTube, Vimeo) exposes to the editor + slash menu. */
export interface EmbedModule {
  key: PluginKey<EmbedPopupState | null>;
  plugin: Plugin<EmbedPopupState | null>;
  /** Slash-menu action: insert a placeholder and open its popup. */
  insertPlaceholder: (view: EditorView, range: { from: number; to: number }) => void;
  /** Replace the open placeholder with a player node pointing at `url`. */
  embed: (view: EditorView, url: string) => void;
  /** Dismiss the popup without touching the document. */
  close: (view: EditorView) => void;
}

function requireNode(name: string): NodeType {
  const type = schema.nodes[name];
  if (!type) {
    throw new Error(`embed editing requires a \`${name}\` node in the schema`);
  }
  return type;
}

/**
 * Build the popup-state plugin and the insert/embed/close actions for one
 * iframe-based provider. YouTube and Vimeo are identical apart from their node
 * names and URL normalization, so they share this factory; the popup UI itself
 * lives in React (mirrored from plugin state, like the slash menu), and
 * `Escape` closes it.
 */
export function createEmbedModule(config: EmbedModuleConfig): EmbedModule {
  const playerType = requireNode(config.nodeName);
  const placeholderType = requireNode(config.placeholderName);
  const paragraphType = requireNode('paragraph');
  const key = new PluginKey<EmbedPopupState | null>(config.keyName);

  const placeholderAt = (state: EditorState, pos: number): boolean =>
    state.doc.nodeAt(pos)?.type === placeholderType;

  /** Select the placeholder at `getPos()` and open its embed popup. */
  const openPopup = (view: EditorView, getPos: () => number | undefined) => {
    const pos = getPos();
    if (pos == null) return;
    view.dispatch(
      view.state.tr
        .setSelection(NodeSelection.create(view.state.doc, pos))
        .setMeta(key, { type: 'open', pos }),
    );
  };

  const close = (view: EditorView) => {
    view.dispatch(view.state.tr.setMeta(key, { type: 'close' }));
  };

  /**
   * Replace the `/` range with a placeholder and open its popup straight away,
   * so the user lands on the Link field instead of having to click the block
   * first. A trailing paragraph is added when needed so the caret has somewhere
   * to go after embedding.
   */
  const insertPlaceholder = (view: EditorView, range: { from: number; to: number }) => {
    const { tr, pos } = insertMediaPlaceholder(view, range, placeholderType, paragraphType);
    tr.setMeta(key, { type: 'open', pos });
    view.dispatch(tr.scrollIntoView());
  };

  const embed = (view: EditorView, url: string) => {
    const open = key.getState(view.state);
    if (!open || !placeholderAt(view.state, open.pos)) return;
    const player = playerType.createAndFill({ src: config.normalizeUrl(url) });
    if (!player) return;
    view.dispatch(
      view.state.tr
        .replaceWith(open.pos, open.pos + 1, player)
        .setMeta(key, { type: 'close' })
        .scrollIntoView(),
    );
    view.focus();
  };

  const plugin = new Plugin<EmbedPopupState | null>({
    key,
    state: {
      init: () => null,
      apply(tr, value): EmbedPopupState | null {
        const meta = tr.getMeta(key) as Meta | undefined;
        if (meta?.type === 'open') return { pos: meta.pos };
        if (meta?.type === 'close' || !value) return null;
        // Follow the placeholder across edits; close once it's gone (e.g. after
        // embedding, or if the user deletes it).
        const pos = tr.mapping.map(value.pos, -1);
        if (tr.doc.nodeAt(pos)?.type !== placeholderType) return null;
        return pos === value.pos ? value : { pos };
      },
    },
    props: {
      nodeViews: {
        [config.placeholderName]: (_node, view, getPos) =>
          new EmbedPlaceholderView(config.block, () => openPopup(view, getPos)),
      },
      handleKeyDown(view, event) {
        if (event.key !== 'Escape' || !key.getState(view.state)) return false;
        close(view);
        return true;
      },
    },
  });

  return { key, plugin, insertPlaceholder, embed, close };
}
