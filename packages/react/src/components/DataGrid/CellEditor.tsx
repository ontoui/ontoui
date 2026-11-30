import * as React from 'react';
import type { Cell, Column, ColumnDef, RowData, Row } from '@tanstack/react-table';
import { NumberField } from '../NumberField';
import { Select } from '../Select';
import styles from './DataGrid.module.css';

/**
 * What a column says about editing its cells. It lives in the column definition's `meta`, which
 * is TanStack's own slot for whatever a table's host needs to hang off a column — so the columns
 * handed to the grid stay plain `ColumnDef`s.
 */
export interface DataGridColumnMeta<TData extends RowData, TValue> {
  /** Lets the column's cells be edited in place. */
  editable?: boolean;
  /** Which editor opens. A text field without it. */
  editor?: DataGridEditor<TData, TValue>;
  /** Returns a message to turn a draft down; the editor stays open showing it. Synchronous. */
  validate?: (value: TValue, row: Row<TData>) => string | undefined;
}

// The merge that puts `DataGridColumnMeta` on TanStack's `ColumnMeta`, so `meta: { editable: true }`
// type-checks in a plain column definition. The body holds only this — no import or export
// statements — because that is the shape `vite-plugin-dts` carries through to the rolled-up
// `dist/index.d.ts`; `RowData` is referenced by `DataGridColumnMeta` above so that the rollup
// emits the import the block needs.
declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface ColumnMeta<TData extends RowData, TValue> extends DataGridColumnMeta<TData, TValue> {}
}

/**
 * Which editor a column opens. The three built-in ones are described rather than rendered, so a
 * column definition stays data; anything else is a component, which is what lets a custom editor
 * hold state and use hooks of its own.
 */
export type DataGridEditor<TData extends RowData, TValue> =
  | { type: 'text' }
  | { type: 'number'; min?: number; max?: number; step?: number; format?: Intl.NumberFormatOptions }
  | { type: 'select'; options: ReadonlyArray<{ value: string; label: string }> }
  | React.ComponentType<DataGridEditorProps<TData, TValue>>;

/** What a custom editor is handed. */
export interface DataGridEditorProps<TData extends RowData, TValue> {
  /** The draft. Starts as the cell's value, or as `typed`, and follows `onChange`. */
  value: TValue;
  onChange: (value: TValue) => void;
  /** Ends the edit with `value`, or with the draft without it — unless `validate` turns it down. */
  commit: (value?: TValue) => void;
  /** Ends the edit and drops the draft. */
  cancel: () => void;
  /** The message `validate` returned for the current draft. */
  error?: string;
  /** The printable key that opened the editor, for an editor that replaces the value with it. */
  typed?: string;
  row: Row<TData>;
  column: Column<TData, TValue>;
  cell: Cell<TData, TValue>;
}

/** Which cell an editor is open in, named the way every other piece of grid state is. */
export interface DataGridCellPosition {
  rowId: string;
  columnId: string;
}

/** What a committed edit reports. */
export interface DataGridCellChange<TData> {
  row: TData;
  rowId: string;
  columnId: string;
  value: unknown;
  previousValue: unknown;
}

/** Where focus goes once an editor closes. */
export type DataGridEditAfter = 'stay' | 'next' | 'previous' | 'none';

/** How an edit session ended: with a value to report, or with the draft dropped. */
export type DataGridEditResult = { kind: 'commit'; value: unknown } | { kind: 'cancel' };

/** Reads a column's editing config off its `meta`, whatever the column's value type. */
export function editorMeta<TData extends RowData>(
  columnDef: ColumnDef<TData, unknown>,
): DataGridColumnMeta<TData, unknown> | undefined {
  return columnDef.meta as DataGridColumnMeta<TData, unknown> | undefined;
}

/** Whether a key press is a character to start typing into the cell with, rather than a command. */
export function isPrintableKey(event: React.KeyboardEvent): boolean {
  return (
    event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey
  );
}

interface CellEditorProps<TData extends RowData> {
  cell: Cell<TData, unknown>;
  editor?: DataGridEditor<TData, unknown>;
  validate?: (value: unknown, row: Row<TData>) => string | undefined;
  /** The printable key that opened this editor, if a key press is what opened it. */
  typed?: string;
  /** The id of the column header, which is what names the control inside. */
  labelId?: string;
  /** The id the validation message is given, so the control can point at it. */
  errorId: string;
  /** Reads a message out to anyone who cannot see the box it appears in. */
  onAnnounce: (message: string) => void;
  onInvalidChange: (invalid: boolean) => void;
  onClose: (result: DataGridEditResult, after: DataGridEditAfter) => void;
}

/**
 * One edit session: the draft, whatever `validate` has to say about it, and the rules for when
 * the session ends. The editor inside — one of the three built-in ones, or the caller's own — only
 * ever reports a value and asks to commit or cancel; everything about where focus lands and what
 * gets reported is settled here.
 */
export function CellEditor<TData extends RowData>({
  cell,
  editor,
  validate,
  typed,
  labelId,
  errorId,
  onAnnounce,
  onInvalidChange,
  onClose,
}: CellEditorProps<TData>) {
  const initial = cell.getValue();
  const [draft, setDraft] = React.useState<unknown>(() => startingDraft(initial, editor, typed));
  const [error, setError] = React.useState<string | undefined>(undefined);

  const wrapper = React.useRef<HTMLDivElement>(null);
  // Whether focus is anywhere in the session. Kept as a flag fed by React's own focus events
  // rather than asked of the DOM, because a select popup is portalled out of the cell while still
  // being part of the editor — and React's events follow the tree it was written in, not the DOM.
  const inside = React.useRef(true);
  // A select pick commits, and the Enter that made the pick then bubbles up to this wrapper — which
  // would commit a second time. One flag closes the session for good.
  const closed = React.useRef(false);
  // The deferred check that decides whether focus has genuinely left the cell, or has only passed
  // between two elements inside it.
  const blurTimer = React.useRef<number>(undefined);

  React.useEffect(() => {
    return () => window.clearTimeout(blurTimer.current);
  }, []);

  // The cell wears the invalid state — it draws the ring — so the grid is told whenever it turns.
  React.useEffect(() => {
    onInvalidChange(error !== undefined);
    return () => onInvalidChange(false);
  }, [error, onInvalidChange]);

  const finish = React.useCallback(
    (result: DataGridEditResult, after: DataGridEditAfter) => {
      if (closed.current) return;
      closed.current = true;
      window.clearTimeout(blurTimer.current);
      onClose(result, after);
    },
    [onClose],
  );

  /**
   * Ends the session with a value, unless `validate` turns it down — in which case the editor
   * stays open holding the message, and the caller is told nothing.
   */
  const commit = React.useCallback(
    (value: unknown, after: DataGridEditAfter) => {
      if (closed.current) return;
      const message = validate?.(value, cell.row);
      if (message !== undefined) {
        setError(message);
        onAnnounce(message);
        return;
      }
      setError(undefined);
      finish({ kind: 'commit', value }, after);
    },
    [validate, cell.row, onAnnounce, finish],
  );

  const cancel = React.useCallback(
    (after: DataGridEditAfter) => finish({ kind: 'cancel' }, after),
    [finish],
  );

  /**
   * Focus leaving the cell ends the session where it stands: a valid draft is kept, an invalid one
   * is dropped rather than holding the user somewhere they have already left. Whether focus has
   * actually left is asked a tick later, so that focus passing from one element inside the editor
   * to another — or out into a portalled popup, which counts as inside — does not read as leaving.
   */
  const handleBlur = () => {
    inside.current = false;
    window.clearTimeout(blurTimer.current);
    // Asked a tick later, so that focus moving from one part of the editor to another — or out
    // into the select's popup, which arrives here as a focus event of its own — reads as staying.
    blurTimer.current = window.setTimeout(() => {
      if (closed.current || inside.current) return;
      // Nothing anywhere in the document has focus — the window itself has gone — so the editor
      // waits rather than closing behind the user's back.
      if (typeof document.hasFocus === 'function' && !document.hasFocus()) return;

      const message = validate?.(draft, cell.row);
      // Focus has already gone somewhere else, so a draft that cannot be kept is dropped rather
      // than the user being hauled back to a cell they have left.
      if (message !== undefined) cancel('none');
      else finish({ kind: 'commit', value: draft }, 'none');
    }, 0);
  };

  const handleFocus = () => {
    inside.current = true;
    window.clearTimeout(blurTimer.current);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      // A pick inside the select popup arrives here already handled, having committed on its own.
      if (!event.defaultPrevented) {
        event.preventDefault();
        commit(draft, 'stay');
      }
      event.stopPropagation();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancel('stay');
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      event.stopPropagation();
      commit(draft, event.shiftKey ? 'previous' : 'next');
      return;
    }
    // A space typed into an editor is a space, not the row's click.
    if (event.key === ' ') event.stopPropagation();
  };

  // The editor is opened by something that was not a click on the control itself, so focus is put
  // where the typing should go. A custom editor that has already taken focus keeps it.
  React.useLayoutEffect(() => {
    const node = wrapper.current;
    if (!node || node.contains(document.activeElement)) return;
    const target = node.querySelector<HTMLElement>('input, button, textarea, [tabindex]');
    target?.focus();
    if (target instanceof HTMLInputElement && typed === undefined) {
      const end = target.value.length;
      target.setSelectionRange(end, end);
    }
    // Mount only: re-running would steal focus back from a popup the editor opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={wrapper}
      className={styles['DataGrid-CellEditor']}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      // A click landing in the editor is aimed at the editor, not at the row behind it.
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      <EditorControl
        cell={cell}
        editor={editor}
        value={draft}
        onChange={(value) => {
          setDraft(value);
          // A draft edited since the message was raised gets a clean slate; the message comes
          // back on the next commit if it is still deserved.
          if (error !== undefined) setError(undefined);
        }}
        commit={(value) => commit(value === undefined ? draft : value, 'stay')}
        cancel={() => cancel('stay')}
        error={error}
        typed={typed}
        labelId={labelId}
        errorId={errorId}
      />
      {error !== undefined ? (
        <div id={errorId} className={styles['DataGrid-EditorError']}>
          {error}
        </div>
      ) : null}
    </div>
  );
}

CellEditor.displayName = 'DataGrid.CellEditor';

/** What the editor opens holding: the cell's value, or the key that opened it where it fits. */
function startingDraft<TData extends RowData>(
  value: unknown,
  editor: DataGridEditor<TData, unknown> | undefined,
  typed: string | undefined,
): unknown {
  if (typed === undefined) return value;
  const kind = editor && typeof editor === 'object' ? editor.type : 'text';
  if (kind === 'text') return typed;
  // A number editor starts from a digit and ignores anything else; a select has nothing to type
  // into, and a custom editor is handed `typed` to do what it likes with.
  if (kind === 'number') return /^[0-9]$/.test(typed) ? Number(typed) : value;
  return value;
}

/** The props every built-in editor is handed, which are a subset of what a custom one gets. */
interface EditorControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  commit: (value?: unknown) => void;
  cancel: () => void;
  error?: string;
  typed?: string;
  labelId?: string;
  errorId: string;
}

/** Whichever of the four kinds of editor the column asked for, handed the session's draft. */
function EditorControl<TData extends RowData>({
  cell,
  editor,
  ...props
}: EditorControlProps & {
  cell: Cell<TData, unknown>;
  editor?: DataGridEditor<TData, unknown>;
}) {
  if (editor !== undefined && typeof editor !== 'object') {
    const Custom = editor;
    return (
      <Custom
        value={props.value}
        onChange={props.onChange}
        commit={props.commit}
        cancel={props.cancel}
        error={props.error}
        typed={props.typed}
        row={cell.row}
        column={cell.column}
        cell={cell}
      />
    );
  }
  if (editor?.type === 'number') return <NumberEditor {...props} {...editor} />;
  if (editor?.type === 'select') return <SelectEditor {...props} options={editor.options} />;
  return <TextEditor {...props} />;
}

/**
 * A bare input rather than the `TextField` chrome: the cell itself draws the ring and holds the
 * padding, so a field with a border and a background of its own would have to be undone again.
 */
function TextEditor({ value, onChange, error, labelId, errorId }: EditorControlProps) {
  return (
    <input
      className={styles['DataGrid-EditorInput']}
      value={value == null ? '' : String(value)}
      aria-labelledby={labelId}
      aria-invalid={error !== undefined || undefined}
      aria-describedby={error !== undefined ? errorId : undefined}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function NumberEditor({
  value,
  onChange,
  error,
  labelId,
  errorId,
  min,
  max,
  step,
  format,
}: EditorControlProps & {
  min?: number;
  max?: number;
  step?: number;
  format?: Intl.NumberFormatOptions;
}) {
  return (
    <NumberField.Root
      className={styles['DataGrid-EditorNumber']}
      value={typeof value === 'number' ? value : null}
      min={min}
      max={max}
      step={step}
      format={format}
      onValueChange={(next) => onChange(next)}
    >
      {/* No steppers: the cell is the size it is, and the arrow keys already step the value. */}
      <NumberField.Input
        className={styles['DataGrid-EditorInput']}
        aria-labelledby={labelId}
        aria-invalid={error !== undefined || undefined}
        aria-describedby={error !== undefined ? errorId : undefined}
      />
    </NumberField.Root>
  );
}

/**
 * The select opens the moment the editor does — there is nothing to do in a select but pick — and
 * a pick commits on the spot. It is not modal: a backdrop and a scroll lock over a grid the user
 * is working their way across would be a lot of machinery for choosing between three words.
 */
function SelectEditor({
  value,
  commit,
  error,
  labelId,
  errorId,
  options,
}: EditorControlProps & { options: ReadonlyArray<{ value: string; label: string }> }) {
  const [open, setOpen] = React.useState(true);
  const trigger = React.useRef<HTMLButtonElement>(null);

  return (
    <Select.Root
      modal={false}
      // The options are already the `{ value, label }` list the trigger reads its label from.
      items={options}
      value={value == null ? '' : String(value)}
      open={open}
      onOpenChange={setOpen}
      onValueChange={(next) => commit(next ?? '')}
    >
      <span
        className={styles['DataGrid-EditorSelectWrap']}
        onKeyDown={(event) => {
          // Enter and Space on the trigger are what open the popup, so they stop here rather than
          // reaching the session above and committing the value that is already in the cell.
          if (event.key === 'Enter' || event.key === ' ') {
            event.stopPropagation();
            return;
          }
          // Base UI takes Escape on the document and hands focus back through a frame, which would
          // race the blur check above. Closing the popup and taking focus back here settles it
          // synchronously; a second Escape reaches the session and cancels.
          if (event.key === 'Escape' && open) {
            event.stopPropagation();
            setOpen(false);
            trigger.current?.focus();
          }
        }}
      >
        <Select.Trigger
          ref={trigger}
          className={styles['DataGrid-EditorSelect']}
          aria-labelledby={labelId}
          aria-invalid={error !== undefined || undefined}
          aria-describedby={error !== undefined ? errorId : undefined}
        />
        <Select.Popup>
          {options.map((option) => (
            <Select.Item key={option.value} value={option.value}>
              {option.label}
            </Select.Item>
          ))}
        </Select.Popup>
      </span>
    </Select.Root>
  );
}
