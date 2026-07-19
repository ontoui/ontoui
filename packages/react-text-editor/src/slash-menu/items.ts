import {
  Calendar,
  Columns2,
  Columns3,
  Columns4,
  File as FileIcon,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Image as ImageIcon,
  List,
  ListOrdered,
  Minus,
  Smile,
  Table as TableIcon,
  TextQuote,
  Video as VideoIcon,
  type LucideIcon,
} from 'lucide-react';
import type { NodeType } from 'prosemirror-model';
import { TextSelection } from 'prosemirror-state';
import { findWrapping } from 'prosemirror-transform';
import type { EditorView } from 'prosemirror-view';

import { LoomIcon, VimeoIcon, YouTubeIcon, type EditorIcon } from '../brand-icons.js';

import { insertColumns } from '../columns/commands.js';
import { COLUMN_COUNTS } from '../columns/spec.js';
import { insertDateChip } from '../date/plugin.js';
import { openEmojiPicker } from '../emoji/plugin.js';
import { insertFilePlaceholder } from '../file/plugin.js';
import { insertImagePlaceholder } from '../image/plugin.js';
import { insertLoomPlaceholder } from '../loom/plugin.js';
import { insertTable } from '../table/commands.js';
import { insertVideoPlaceholder } from '../video/plugin.js';
import { insertVimeoPlaceholder } from '../vimeo/plugin.js';
import { insertYouTubePlaceholder } from '../youtube/plugin.js';
import { schema } from '../schema.js';

/** Document range spanning the triggering `/` through the caret. */
export interface SlashRange {
  /** Position of the `/`. */
  from: number;
  /** Position of the caret (end of the query). */
  to: number;
}

/** A single entry in the slash menu. */
export interface SlashItem {
  /** Label of the section this item belongs to (its header in the menu). */
  group: string;
  /** Icon shown to the left of the title. */
  icon: EditorIcon;
  /** Label shown in the menu. */
  title: string;
  /** Secondary line describing what the item does. */
  description: string;
  /** Lowercase terms matched against the typed query. */
  keywords: string[];
  /** Apply the item: replace `range` and transform the block. */
  run: (view: EditorView, range: SlashRange) => void;
}

/** A labeled section of the slash menu. */
interface SlashGroup {
  /** Header shown above the group's items. */
  label: string;
  /** Items in the group, in display order. */
  items: Omit<SlashItem, 'group'>[];
}

/** Column-layout icon keyed by column count. */
const COLUMN_ICONS: Record<number, LucideIcon> = {
  2: Columns2,
  3: Columns3,
  4: Columns4,
};

function requireNode(name: string): NodeType {
  const type = schema.nodes[name];
  if (!type) {
    throw new Error(`slash menu requires a \`${name}\` node in the schema`);
  }
  return type;
}

const headingType = requireNode('heading');
const bulletListType = requireNode('bullet_list');
const orderedListType = requireNode('ordered_list');
const blockquoteType = requireNode('blockquote');
const horizontalRuleType = requireNode('horizontal_rule');
const paragraphType = requireNode('paragraph');

/** Replace the slash range and turn the current block into a heading. */
function setHeading(level: number) {
  return (view: EditorView, range: SlashRange) => {
    const tr = view.state.tr.delete(range.from, range.to);
    const $from = tr.selection.$from;
    tr.setBlockType($from.before(), $from.after(), headingType, { level });
    view.dispatch(tr.scrollIntoView());
  };
}

/** Replace the slash range and wrap the current block in `wrapperType`. */
function wrapInNode(wrapperType: NodeType) {
  return (view: EditorView, range: SlashRange) => {
    const tr = view.state.tr.delete(range.from, range.to);
    const blockRange = tr.selection.$from.blockRange();
    if (blockRange) {
      const wrapping = findWrapping(blockRange, wrapperType);
      if (wrapping) tr.wrap(blockRange, wrapping);
    }
    view.dispatch(tr.scrollIntoView());
  };
}

/**
 * Replace the slash range with a leaf block (`<hr>`, image placeholder, …).
 *
 * `replaceSelectionWith` leaves the new block selected as a node. If nothing
 * editable follows it, append a paragraph so the caret has somewhere to land,
 * then drop the caret into the next text block so typing can continue.
 */
function replaceWithLeafBlock(blockType: NodeType) {
  return (view: EditorView, range: SlashRange) => {
    const tr = view.state.tr.delete(range.from, range.to);
    tr.replaceSelectionWith(blockType.create());

    const after = tr.doc.resolve(tr.selection.to);
    if (!after.nodeAfter?.isTextblock) {
      tr.insert(after.pos, paragraphType.createAndFill()!);
    }
    tr.setSelection(TextSelection.near(tr.doc.resolve(tr.selection.to)));
    view.dispatch(tr.scrollIntoView());
  };
}

/**
 * Slash items split into labeled sections. Groups render in this order, with
 * their `label` shown as a header above each section's items.
 */
const SLASH_GROUPS: SlashGroup[] = [
  {
    label: 'Basic blocks',
    items: [
      {
        icon: Heading1,
        title: 'Heading 1',
        description: 'Big section heading',
        keywords: ['heading 1', 'h1', 'title'],
        run: setHeading(1),
      },
      {
        icon: Heading2,
        title: 'Heading 2',
        description: 'Medium section heading',
        keywords: ['heading 2', 'h2', 'subtitle'],
        run: setHeading(2),
      },
      {
        icon: Heading3,
        title: 'Heading 3',
        description: 'Small section heading',
        keywords: ['heading 3', 'h3'],
        run: setHeading(3),
      },
      {
        icon: Heading4,
        title: 'Heading 4',
        description: 'Smaller section heading',
        keywords: ['heading 4', 'h4'],
        run: setHeading(4),
      },
      {
        icon: List,
        title: 'Bullet List',
        description: 'Create a simple bulleted list',
        keywords: ['bullet list', 'unordered list', 'bullets', 'ul'],
        run: wrapInNode(bulletListType),
      },
      {
        icon: ListOrdered,
        title: 'Numbered List',
        description: 'Create a list with numbering',
        keywords: ['numbered list', 'number list', 'ordered list', 'ol'],
        run: wrapInNode(orderedListType),
      },
      {
        icon: TextQuote,
        title: 'Quote',
        description: 'Capture a quote',
        keywords: ['quote', 'blockquote', 'quotation', 'cite', 'callout'],
        run: wrapInNode(blockquoteType),
      },
      {
        icon: Minus,
        title: 'Divider',
        description: 'Visually divide blocks',
        keywords: ['divider', 'horizontal rule', 'hr', 'line', 'separator'],
        run: replaceWithLeafBlock(horizontalRuleType),
      },
    ],
  },
  {
    label: 'Media',
    items: [
      {
        icon: ImageIcon,
        title: 'Image',
        description: 'Embed an image from a link',
        keywords: ['image', 'photo', 'picture', 'img', 'embed'],
        run: insertImagePlaceholder,
      },
      {
        icon: VideoIcon,
        title: 'Video',
        description: 'Embed a video from a link',
        keywords: ['video', 'movie', 'clip', 'media', 'embed'],
        run: insertVideoPlaceholder,
      },
      {
        icon: YouTubeIcon,
        title: 'YouTube',
        description: 'Embed a YouTube video from a link',
        keywords: ['youtube', 'yt', 'video', 'embed'],
        run: insertYouTubePlaceholder,
      },
      {
        icon: VimeoIcon,
        title: 'Vimeo',
        description: 'Embed a Vimeo video from a link',
        keywords: ['vimeo', 'video', 'embed'],
        run: insertVimeoPlaceholder,
      },
      {
        icon: LoomIcon,
        title: 'Loom',
        description: 'Embed a Loom video from a link',
        keywords: ['loom', 'video', 'screen', 'recording', 'embed'],
        run: insertLoomPlaceholder,
      },
      {
        icon: FileIcon,
        title: 'File',
        description: 'Attach a file from a link',
        keywords: ['file', 'attachment', 'attach', 'document', 'doc'],
        run: insertFilePlaceholder,
      },
    ],
  },
  {
    label: 'Advanced',
    items: [
      {
        icon: TableIcon,
        title: 'Table',
        description: 'Add a table with rows and columns',
        keywords: ['table', 'grid', 'rows', 'columns', 'spreadsheet'],
        run: insertTable,
      },
      ...COLUMN_COUNTS.map(
        (count): Omit<SlashItem, 'group'> => ({
          icon: COLUMN_ICONS[count] ?? Columns2,
          title: `${count} columns`,
          description: `Place blocks side by side in ${count} columns`,
          keywords: [`${count} columns`, 'columns', 'column', 'layout', 'grid'],
          run: insertColumns(count),
        }),
      ),
    ],
  },
  {
    label: 'Inline',
    items: [
      {
        icon: Calendar,
        title: 'Date',
        description: 'Insert a date, defaulting to today',
        keywords: ['date', 'today', 'calendar', 'day', 'time'],
        run: insertDateChip,
      },
      {
        icon: Smile,
        title: 'Emoji',
        description: 'Pick an emoji to insert inline',
        keywords: ['emoji', 'emoticon', 'smiley', 'reaction', 'face'],
        run: openEmojiPicker,
      },
    ],
  },
];

/**
 * Flat list of every slash item, in display order, each tagged with its
 * group. The menu reads the `group` field to render section headers.
 */
export const SLASH_ITEMS: SlashItem[] = SLASH_GROUPS.flatMap(({ label, items }) =>
  items.map((item) => ({ ...item, group: label })),
);

/** Items whose keywords contain the (trimmed, lowercased) query. */
export function filterSlashItems(query: string): SlashItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return SLASH_ITEMS;
  return SLASH_ITEMS.filter((item) => item.keywords.some((keyword) => keyword.includes(q)));
}
