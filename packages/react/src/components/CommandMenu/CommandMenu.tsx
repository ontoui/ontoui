import * as React from 'react';
import { Autocomplete as AutocompleteBase } from '@base-ui/react/autocomplete';
import styles from './CommandMenu.module.css';

export interface CommandMenuRootProps {
  children?: React.ReactNode;
  className?: string;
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
}

const Root = function Root({
  children,
  className,
  items,
  value,
  defaultValue,
  onValueChange,
}: CommandMenuRootProps) {
  return (
    <AutocompleteBase.Root
      inline
      items={items}
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
    >
      <div className={[styles.CommandMenu, className].filter(Boolean).join(' ')}>{children}</div>
    </AutocompleteBase.Root>
  );
};
Root.displayName = 'CommandMenu.Root';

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
}

const Item = React.forwardRef<HTMLDivElement, CommandMenuItemProps>(function Item(
  { children, className, value, disabled, onClick, ...rest },
  ref,
) {
  return (
    <AutocompleteBase.Item
      ref={ref}
      value={value}
      disabled={disabled}
      onClick={onClick}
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
  Input,
  List,
  Empty,
  Item,
  Group,
  GroupLabel,
  Separator,
};
