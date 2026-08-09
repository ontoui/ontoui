import * as React from 'react';
import { Autocomplete as AutocompleteBase } from '@base-ui/react/autocomplete';
import { Dialog } from '@base-ui/react/dialog';
import styles from './CommandMenu.module.css';
import { Button } from '../Button';

interface CommandMenuContextValue {
  items?: readonly unknown[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  close: () => void;
}

const CommandMenuContext = React.createContext<CommandMenuContextValue | null>(null);

function useCommandMenuContext(part: string): CommandMenuContextValue {
  const context = React.useContext(CommandMenuContext);
  if (!context) {
    throw new Error(`CommandMenu.${part} must be rendered inside CommandMenu.Root.`);
  }
  return context;
}

export interface CommandMenuRootProps {
  children?: React.ReactNode;
  /**
   * The items to filter against the search query.
   * Can be a flat array of items or an array of groups with items.
   */
  items?: readonly unknown[];
  /**
   * The search query value. Use when controlled.
   */
  value?: string;
  /**
   * The uncontrolled search query when initially rendered.
   */
  defaultValue?: string;
  /**
   * Event handler called when the search query changes.
   */
  onValueChange?: (value: string) => void;
  /**
   * Whether the command menu is open. Use when controlled.
   */
  open?: boolean;
  /**
   * Whether the command menu is open when initially rendered.
   * @default false
   */
  defaultOpen?: boolean;
  /**
   * Event handler called when the command menu is opened or closed.
   */
  onOpenChange?: (open: boolean) => void;
}

const Root = function Root({
  children,
  items,
  value,
  defaultValue,
  onValueChange,
  open,
  defaultOpen = false,
  onOpenChange,
}: CommandMenuRootProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : uncontrolledOpen;

  // Kept in a ref so `close` stays stable across renders and doesn't invalidate
  // the context value on every keystroke in the input.
  const onOpenChangeRef = React.useRef(onOpenChange);
  const isControlledRef = React.useRef(isControlled);
  React.useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
    isControlledRef.current = isControlled;
  });

  const setOpen = React.useCallback((nextOpen: boolean) => {
    if (!isControlledRef.current) {
      setUncontrolledOpen(nextOpen);
    }
    onOpenChangeRef.current?.(nextOpen);
  }, []);

  const close = React.useCallback(() => setOpen(false), [setOpen]);

  const context = React.useMemo<CommandMenuContextValue>(
    () => ({ items, value, defaultValue, onValueChange, close }),
    [items, value, defaultValue, onValueChange, close],
  );

  return (
    <CommandMenuContext.Provider value={context}>
      <Dialog.Root open={isOpen} onOpenChange={setOpen}>
        {children}
      </Dialog.Root>
    </CommandMenuContext.Provider>
  );
};
Root.displayName = 'CommandMenu.Root';

export interface CommandMenuTriggerProps {
  children?: React.ReactNode;
  /** @default <Button.Root /> */
  render?: React.ReactElement;
}

const Trigger = function Trigger({
  children,
  render = <Button.Root variant="secondary" />,
}: CommandMenuTriggerProps) {
  return <Dialog.Trigger render={render}>{children}</Dialog.Trigger>;
};
Trigger.displayName = 'CommandMenu.Trigger';

export interface CommandMenuPanelProps {
  children?: React.ReactNode;
  className?: string;
  /**
   * The accessible name of the dialog.
   * @default 'Command menu'
   */
  'aria-label'?: string;
}

const Panel = React.forwardRef<HTMLDivElement, CommandMenuPanelProps>(function Panel(
  { children, className, 'aria-label': ariaLabel = 'Command menu', ...rest },
  ref,
) {
  const { items, value, defaultValue, onValueChange } = useCommandMenuContext('Panel');

  return (
    <Dialog.Portal>
      <Dialog.Backdrop className={styles['CommandMenu-Backdrop']} />
      <Dialog.Popup
        ref={ref}
        aria-label={ariaLabel}
        className={[styles.CommandMenu, className].filter(Boolean).join(' ')}
        {...rest}
      >
        <AutocompleteBase.Root
          inline
          items={items}
          value={value}
          defaultValue={defaultValue}
          onValueChange={onValueChange}
        >
          {children}
        </AutocompleteBase.Root>
      </Dialog.Popup>
    </Dialog.Portal>
  );
});
Panel.displayName = 'CommandMenu.Panel';

export interface CommandMenuInputProps {
  className?: string;
  placeholder?: string;
  disabled?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, CommandMenuInputProps>(function Input(
  { className, placeholder, disabled, ...rest },
  ref,
) {
  return (
    <div className={styles['CommandMenu-InputWrapper']}>
      <svg
        className={styles['CommandMenu-SearchIcon']}
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <AutocompleteBase.Input
        ref={ref}
        placeholder={placeholder}
        disabled={disabled}
        className={[styles['CommandMenu-Input'], className].filter(Boolean).join(' ')}
        {...rest}
      />
    </div>
  );
});
Input.displayName = 'CommandMenu.Input';

export interface CommandMenuListProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  children?: React.ReactNode | ((item: any, index: number) => React.ReactNode);
  className?: string;
}

const List = React.forwardRef<HTMLDivElement, CommandMenuListProps>(function List(
  { children, className, ...rest },
  ref,
) {
  return (
    <AutocompleteBase.List
      ref={ref}
      className={[styles['CommandMenu-List'], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </AutocompleteBase.List>
  );
});
List.displayName = 'CommandMenu.List';

export interface CommandMenuEmptyProps {
  children?: React.ReactNode;
  className?: string;
}

const Empty = React.forwardRef<HTMLDivElement, CommandMenuEmptyProps>(function Empty(
  { children, className, ...rest },
  ref,
) {
  return (
    <AutocompleteBase.Empty
      ref={ref}
      className={[styles['CommandMenu-Empty'], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </AutocompleteBase.Empty>
  );
});
Empty.displayName = 'CommandMenu.Empty';

export interface CommandMenuItemProps {
  children?: React.ReactNode;
  className?: string;
  /**
   * A unique value that identifies this item.
   */
  value?: unknown;
  disabled?: boolean;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  /**
   * Whether choosing this item closes the command menu.
   * @default true
   */
  closeOnSelect?: boolean;
}

const Item = React.forwardRef<HTMLDivElement, CommandMenuItemProps>(function Item(
  { children, className, value, disabled, onClick, closeOnSelect = true, ...rest },
  ref,
) {
  const { close } = useCommandMenuContext('Item');

  const handleClick = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      onClick?.(event);
      if (closeOnSelect) {
        close();
      }
    },
    [onClick, closeOnSelect, close],
  );

  return (
    <AutocompleteBase.Item
      ref={ref}
      value={value}
      disabled={disabled}
      onClick={handleClick}
      className={[styles['CommandMenu-Item'], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </AutocompleteBase.Item>
  );
});
Item.displayName = 'CommandMenu.Item';

export interface CommandMenuGroupProps {
  children?: React.ReactNode;
  className?: string;
}

const Group = React.forwardRef<HTMLDivElement, CommandMenuGroupProps>(function Group(
  { children, className, ...rest },
  ref,
) {
  return (
    <AutocompleteBase.Group
      ref={ref}
      className={[styles['CommandMenu-Group'], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </AutocompleteBase.Group>
  );
});
Group.displayName = 'CommandMenu.Group';

export interface CommandMenuGroupLabelProps {
  children?: React.ReactNode;
  className?: string;
}

const GroupLabel = React.forwardRef<HTMLDivElement, CommandMenuGroupLabelProps>(function GroupLabel(
  { children, className, ...rest },
  ref,
) {
  return (
    <AutocompleteBase.GroupLabel
      ref={ref}
      className={[styles['CommandMenu-GroupLabel'], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </AutocompleteBase.GroupLabel>
  );
});
GroupLabel.displayName = 'CommandMenu.GroupLabel';

export interface CommandMenuSeparatorProps {
  className?: string;
}

const Separator = React.forwardRef<HTMLDivElement, CommandMenuSeparatorProps>(function Separator(
  { className, ...rest },
  ref,
) {
  return (
    <AutocompleteBase.Separator
      ref={ref}
      className={[styles['CommandMenu-Separator'], className].filter(Boolean).join(' ')}
      {...rest}
    />
  );
});
Separator.displayName = 'CommandMenu.Separator';

export const CommandMenu = {
  Root,
  Trigger,
  Panel,
  Input,
  List,
  Empty,
  Item,
  Group,
  GroupLabel,
  Separator,
};
