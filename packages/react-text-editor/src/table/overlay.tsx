import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  PanelLeft,
  PanelTop,
  Plus,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import { cx } from '../cx.js';
import styles from './overlay.module.css';

/** Pixel offsets of each row and column within the table, measured live. */
export interface TableGeometry {
  /** Rendered table width, in pixels. */
  width: number;
  /** Rendered table height, in pixels. */
  height: number;
  /** Table's top edge relative to the overlay origin. */
  top: number;
  /** Table's left edge relative to the overlay origin. */
  left: number;
  /** Top / height of each row, relative to the overlay origin. */
  rows: { top: number; height: number }[];
  /** Left / width of each column, relative to the overlay origin. */
  cols: { left: number; width: number }[];
}

/** Callbacks the overlay invokes against the live table at its document position. */
export interface TableOverlayActions {
  selectRow(index: number): void;
  selectColumn(index: number): void;
  insertRow(at: number): void;
  insertColumn(at: number): void;
  deleteRow(index: number): void;
  deleteColumn(index: number): void;
  appendRow(): void;
  appendColumn(): void;
  toggleHeaderRow(): void;
  toggleHeaderColumn(): void;
  isHeaderRow(): boolean;
  isHeaderColumn(): boolean;
}

interface TableOverlayProps {
  geometry: TableGeometry | null;
  /** Whether the table is hovered; chrome is hidden otherwise. */
  hovered: boolean;
  actions: TableOverlayActions;
}

/** Width of the grip gutters; they sit just outside the table edges. */
const GUTTER = 8;
/** Thickness of the "add row / add column" edge bars. */
const ADD_BAR = 16;

type OpenMenu = { axis: 'row' | 'col'; index: number; x: number; y: number };

/**
 * The chrome drawn over a table by its node view: row/column grips
 * for selecting and acting on a line, and "+" bars on the bottom and right
 * edges for appending. Everything is absolutely positioned from {@link
 * TableGeometry} (measured from the live DOM) and only shows on hover, so the
 * table reads as a plain table until you reach for it.
 *
 * The container is click-through (`pointer-events: none`); only the grips,
 * bars, and menu opt back in, so editing inside cells is never intercepted.
 */
export function TableOverlay({ geometry, hovered, actions }: TableOverlayProps) {
  const [menu, setMenu] = useState<OpenMenu | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Dismiss the menu when the pointer goes down anywhere outside the chrome
  // (e.g. back into a cell, or another block).
  useEffect(() => {
    if (!menu) return;
    const onDown = (event: globalThis.PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest('[data-table-chrome]')) setMenu(null);
    };
    window.addEventListener('pointerdown', onDown, true);
    return () => window.removeEventListener('pointerdown', onDown, true);
  }, [menu]);

  // Geometry is measured after layout; render nothing until it arrives.
  if (!geometry) return null;

  const chromeVisible = hovered || menu !== null;

  const openMenu = (axis: 'row' | 'col', index: number, event: ReactPointerEvent) => {
    event.preventDefault();
    if (axis === 'row') actions.selectRow(index);
    else actions.selectColumn(index);
    setMenu({ axis, index, x: event.clientX, y: event.clientY });
  };

  return (
    <div ref={rootRef} className={styles.container}>
      {/* Column grips, along the top edge. */}
      {chromeVisible &&
        geometry.cols.map((col, index) => (
          <Grip
            key={`col-${index}`}
            style={{
              left: col.left + col.width / 2 - 10,
              width: 20,
              top: geometry.top - GUTTER + GUTTER / 2,
              height: GUTTER,
            }}
            label={`Select column ${index + 1}`}
            onOpen={(event) => openMenu('col', index, event)}
          />
        ))}

      {/* Row grips, along the left edge. */}
      {chromeVisible &&
        geometry.rows.map((row, index) => (
          <Grip
            key={`row-${index}`}
            style={{
              top: row.top + row.height / 2 - 10,
              height: 20,
              left: geometry.left - GUTTER + GUTTER / 2,
              width: GUTTER,
            }}
            label={`Select row ${index + 1}`}
            onOpen={(event) => openMenu('row', index, event)}
          />
        ))}

      {/* Append-column bar on the right edge. */}
      {chromeVisible && (
        <AddBar
          orientation="col"
          style={{
            left: geometry.left + geometry.width,
            top: geometry.top,
            width: ADD_BAR,
            height: geometry.height,
          }}
          label="Add column"
          onAdd={actions.appendColumn}
        />
      )}

      {/* Append-row bar on the bottom edge. */}
      {chromeVisible && (
        <AddBar
          orientation="row"
          style={{
            left: geometry.left,
            top: geometry.top + geometry.height,
            width: geometry.width,
            height: ADD_BAR,
          }}
          label="Add row"
          onAdd={actions.appendRow}
        />
      )}

      {menu && <LineMenu menu={menu} actions={actions} onClose={() => setMenu(null)} />}
    </div>
  );
}

/** A row or column selection handle. */
function Grip({
  style,
  label,
  onOpen,
}: {
  style: CSSProperties;
  label: string;
  onOpen: (event: ReactPointerEvent) => void;
}) {
  return (
    <div
      data-table-chrome
      role="button"
      aria-label={label}
      title={label}
      onPointerDown={onOpen}
      className={styles.grip}
      style={style}
    />
  );
}

/** A full-edge "+" bar that appends a row or column on click. */
function AddBar({
  orientation,
  style,
  label,
  onAdd,
}: {
  orientation: 'row' | 'col';
  style: CSSProperties;
  label: string;
  onAdd: () => void;
}) {
  return (
    <div
      data-table-chrome
      role="button"
      aria-label={label}
      title={label}
      onPointerDown={(event) => {
        event.preventDefault();
        onAdd();
      }}
      className={cx(styles.addBar, orientation === 'row' ? styles.addBarRow : styles.addBarCol)}
      style={style}
    >
      <span className={styles.addBarInner}>
        <Plus size={14} aria-hidden />
      </span>
    </div>
  );
}

/** The little action menu shown after clicking a row or column grip. */
function LineMenu({
  menu,
  actions,
  onClose,
}: {
  menu: OpenMenu;
  actions: TableOverlayActions;
  onClose: () => void;
}) {
  const isRow = menu.axis === 'row';
  const run = (fn: () => void) => () => {
    fn();
    onClose();
  };

  const items: { label: string; icon: LucideIcon; onClick: () => void; danger?: boolean }[] = isRow
    ? [
        ...(menu.index === 0
          ? [
              {
                label: actions.isHeaderRow() ? 'Remove header row' : 'Header row',
                icon: PanelTop,
                onClick: run(actions.toggleHeaderRow),
              },
            ]
          : []),
        {
          label: 'Insert above',
          icon: ArrowUpIcon,
          onClick: run(() => actions.insertRow(menu.index)),
        },
        {
          label: 'Insert below',
          icon: ArrowDownIcon,
          onClick: run(() => actions.insertRow(menu.index + 1)),
        },
        {
          label: 'Delete row',
          icon: Trash2,
          onClick: run(() => actions.deleteRow(menu.index)),
          danger: true,
        },
      ]
    : [
        ...(menu.index === 0
          ? [
              {
                label: actions.isHeaderColumn() ? 'Remove header column' : 'Header column',
                icon: PanelLeft,
                onClick: run(actions.toggleHeaderColumn),
              },
            ]
          : []),
        {
          label: 'Insert left',
          icon: ArrowLeftIcon,
          onClick: run(() => actions.insertColumn(menu.index)),
        },
        {
          label: 'Insert right',
          icon: ArrowRightIcon,
          onClick: run(() => actions.insertColumn(menu.index + 1)),
        },
        {
          label: 'Delete column',
          icon: Trash2,
          onClick: run(() => actions.deleteColumn(menu.index)),
          danger: true,
        },
      ];

  return (
    <div data-table-chrome className={styles.menu} style={{ left: menu.x, top: menu.y }}>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.label}
            type="button"
            onPointerDown={(event) => {
              event.preventDefault();
              item.onClick();
            }}
            className={cx(styles.menuItem, item.danger && styles.menuItemDanger)}
          >
            <Icon size={15} aria-hidden className={styles.menuItemIcon} />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
