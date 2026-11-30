import * as React from 'react';
import { Menu as MenuBase } from '@base-ui/react/menu';
import styles from './Dropdown.module.css';
import { Button } from '../Button';

export type DropdownSide = 'top' | 'right' | 'bottom' | 'left';

export type DropdownAlign = 'start' | 'center' | 'end';

/**
 * Whether a `Dropdown.Popup` belongs to a submenu rather than to the menu the trigger opens. The
 * two are placed differently — one drops below its button, the other opens beside the item that
 * leads to it — so `Dropdown.Popup` reads this to pick its defaults.
 */
const SubmenuContext = React.createContext(false);

function cx(...classNames: (string | undefined)[]): string {
  return classNames.filter(Boolean).join(' ');
}

const CheckIcon = (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <path
      d="M2 6l3 3 5-5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ChevronRightIcon = (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <path
      d="M4.5 2.5L8 6l-3.5 3.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export interface DropdownRootProps {
  children?: React.ReactNode;
  /**
   * Whether the menu is open. Pass it together with `onOpenChange` to control the menu from
   * outside; leave it out and the menu keeps its own state.
   */
  open?: boolean;
  /**
   * Whether the menu starts open, when it keeps its own state.
   * @default false
   */
  defaultOpen?: boolean;
  /**
   * Whether the menu ignores the user: the trigger does not open it.
   * @default false
   */
  disabled?: boolean;
  /**
   * Whether the menu takes the page over while it is open — the scroll locked and clicks outside
   * it only closing it. Turn it off where the menu sits inside something the user is still
   * working in.
   * @default true
   */
  modal?: boolean;
  /** Called when the menu opens or closes, with whether it is now open. */
  onOpenChange?: (open: boolean) => void;
}

const Root = function Root({
  children,
  open,
  defaultOpen,
  disabled,
  modal,
  onOpenChange,
}: DropdownRootProps) {
  return (
    <SubmenuContext.Provider value={false}>
      <MenuBase.Root
        open={open}
        defaultOpen={defaultOpen}
        disabled={disabled}
        modal={modal}
        onOpenChange={onOpenChange}
      >
        {children}
      </MenuBase.Root>
    </SubmenuContext.Provider>
  );
};
Root.displayName = 'Dropdown.Root';

export interface DropdownTriggerProps {
  /** The trigger's label. Plain text is laid out as a `Button.Text`. */
  children?: React.ReactNode;
  /** Appended to the class list on the trigger, after its own classes. */
  className?: string;
  /**
   * Whether the trigger ignores clicks and key presses.
   * @default false
   */
  disabled?: boolean;
  /**
   * The element the trigger renders. Pass another element, such as an icon-only
   * `<Button.Root />`, to change what opens the menu.
   * @default <Button.Root variant="secondary" />
   */
  render?: React.ReactElement;
}

const Trigger = React.forwardRef<HTMLButtonElement, DropdownTriggerProps>(function Trigger(
  { children, className, disabled, render = <Button.Root variant="secondary" />, ...rest },
  ref,
) {
  return (
    <MenuBase.Trigger ref={ref} className={className} disabled={disabled} render={render} {...rest}>
      {children}
    </MenuBase.Trigger>
  );
});
Trigger.displayName = 'Dropdown.Trigger';

export interface DropdownPopupProps {
  children?: React.ReactNode;
  /** Appended to the class list on the popup, after its own classes. */
  className?: string;
  /**
   * The side of the trigger the menu opens on. A submenu opens beside the item that leads to it,
   * on the side the text runs towards, unless a side is given.
   * @default 'bottom'
   */
  side?: DropdownSide;
  /**
   * Which edge of the trigger the menu lines up with along that side. `start` lines the menu's
   * leading edge up with the trigger's, `center` centres it, and `end` lines up the far edges.
   * @default 'start'
   */
  align?: DropdownAlign;
  /**
   * The gap between the trigger and the menu, in pixels. A submenu defaults to `4`, which sets
   * it against the edge of the menu it opens from.
   * @default 6
   */
  sideOffset?: number;
  /**
   * How far the menu is shifted along the trigger's side, in pixels. A submenu defaults to `-5`,
   * which lines its first item up with the item that opened it.
   * @default 0
   */
  alignOffset?: number;
}

const Popup = React.forwardRef<HTMLDivElement, DropdownPopupProps>(function Popup(
  { children, className, side, align = 'start', sideOffset, alignOffset, ...rest },
  ref,
) {
  const isSubmenu = React.useContext(SubmenuContext);

  return (
    <MenuBase.Portal>
      <MenuBase.Positioner
        className={styles['Dropdown-Positioner']}
        // A submenu is left to Base UI's own `inline-end`, so it opens on the right in
        // left-to-right text and on the left in right-to-left.
        side={side ?? (isSubmenu ? undefined : 'bottom')}
        align={align}
        sideOffset={sideOffset ?? (isSubmenu ? 4 : 6)}
        alignOffset={alignOffset ?? (isSubmenu ? -5 : 0)}
      >
        <MenuBase.Popup ref={ref} className={cx(styles['Dropdown-Popup'], className)} {...rest}>
          {children}
        </MenuBase.Popup>
      </MenuBase.Positioner>
    </MenuBase.Portal>
  );
});
Popup.displayName = 'Dropdown.Popup';

export interface DropdownItemProps {
  /** What the item shows. A word or two naming the action, optionally led by an icon. */
  children?: React.ReactNode;
  /** Appended to the class list on the item, after its own classes. */
  className?: string;
  /**
   * Whether the item ignores the user. A disabled item is still announced, but cannot be chosen.
   * @default false
   */
  disabled?: boolean;
  /**
   * The text matched when the user types to jump to an item. Defaults to the item's own text; set
   * it when the item's content is not plain text.
   */
  label?: string;
  /**
   * Whether choosing the item closes the menu.
   * @default true
   */
  closeOnClick?: boolean;
  /** Called when the item is chosen — by a click, or by Enter or Space while it is highlighted. */
  onClick?: (event: React.MouseEvent<HTMLDivElement>) => void;
}

const Item = React.forwardRef<HTMLDivElement, DropdownItemProps>(function Item(
  { children, className, disabled, label, closeOnClick, onClick, ...rest },
  ref,
) {
  return (
    <MenuBase.Item
      ref={ref}
      className={cx(styles['Dropdown-Item'], className)}
      disabled={disabled}
      label={label}
      closeOnClick={closeOnClick}
      onClick={onClick}
      {...rest}
    >
      {children}
    </MenuBase.Item>
  );
});
Item.displayName = 'Dropdown.Item';

export interface DropdownIconProps {
  /** The icon itself — an inline `<svg>` or a component from an icon library. */
  children?: React.ReactNode;
  /** Appended to the class list on the icon's `<span>`, after its own classes. */
  className?: string;
}

/**
 * A 16px icon leading an item's text. It works in every kind of item — written first, before the
 * text, it takes the row's leading edge — and is muted until its row is highlighted.
 */
const Icon = React.forwardRef<HTMLSpanElement, DropdownIconProps>(function Icon(
  { children, className, ...rest },
  ref,
) {
  return (
    <span ref={ref} className={cx(styles['Dropdown-Icon'], className)} {...rest}>
      {children}
    </span>
  );
});
Icon.displayName = 'Dropdown.Icon';

export interface DropdownLinkItemProps {
  /** What the link shows. A word or two naming where it goes. */
  children?: React.ReactNode;
  /** Appended to the class list on the link, after its own classes. */
  className?: string;
  /** The URL the link goes to. */
  href?: string;
  /** Where to open the link, as on an `<a>`, such as `_blank` for a new tab. */
  target?: string;
  /** How the linked page relates to this one, as on an `<a>`. */
  rel?: string;
  /**
   * The text matched when the user types to jump to an item. Defaults to the link's own text.
   */
  label?: string;
  /**
   * Whether following the link closes the menu.
   * @default true
   */
  closeOnClick?: boolean;
  /**
   * The element the link renders. Pass your router's link component, such as `<Link />`, to
   * navigate without a full page load.
   * @default <a />
   */
  render?: React.ReactElement;
}

const LinkItem = React.forwardRef<HTMLAnchorElement, DropdownLinkItemProps>(function LinkItem(
  { children, className, label, closeOnClick = true, ...rest },
  ref,
) {
  return (
    <MenuBase.LinkItem
      ref={ref}
      className={cx(styles['Dropdown-Item'], styles['Dropdown-LinkItem'], className)}
      label={label}
      closeOnClick={closeOnClick}
      {...rest}
    >
      {children}
    </MenuBase.LinkItem>
  );
});
LinkItem.displayName = 'Dropdown.LinkItem';

export interface DropdownCheckboxItemProps {
  /** The setting the item turns on and off. */
  children?: React.ReactNode;
  /** Appended to the class list on the item, after its own classes. */
  className?: string;
  /**
   * Whether the item is ticked. Pass it together with `onCheckedChange` to control the item from
   * outside; leave it out and the item keeps its own state.
   */
  checked?: boolean;
  /**
   * Whether the item starts ticked, when it keeps its own state.
   * @default false
   */
  defaultChecked?: boolean;
  /**
   * Whether the item ignores the user.
   * @default false
   */
  disabled?: boolean;
  /**
   * The text matched when the user types to jump to an item. Defaults to the item's own text.
   */
  label?: string;
  /**
   * Whether ticking the item closes the menu. Left open by default, so several settings can be
   * changed in one visit.
   * @default false
   */
  closeOnClick?: boolean;
  /** Called when the item is ticked or unticked, with whether it is now ticked. */
  onCheckedChange?: (checked: boolean) => void;
}

const CheckboxItem = React.forwardRef<HTMLDivElement, DropdownCheckboxItemProps>(
  function CheckboxItem(
    {
      children,
      className,
      checked,
      defaultChecked,
      disabled,
      label,
      closeOnClick,
      onCheckedChange,
      ...rest
    },
    ref,
  ) {
    return (
      <MenuBase.CheckboxItem
        ref={ref}
        className={cx(styles['Dropdown-Item'], className)}
        checked={checked}
        defaultChecked={defaultChecked}
        disabled={disabled}
        label={label}
        closeOnClick={closeOnClick}
        onCheckedChange={onCheckedChange}
        {...rest}
      >
        <span className={styles['Dropdown-ItemLabel']}>{children}</span>
        <MenuBase.CheckboxItemIndicator className={styles['Dropdown-ItemIndicator']}>
          {CheckIcon}
        </MenuBase.CheckboxItemIndicator>
      </MenuBase.CheckboxItem>
    );
  },
);
CheckboxItem.displayName = 'Dropdown.CheckboxItem';

export interface DropdownRadioGroupProps {
  /** The `Dropdown.RadioItem`s to choose between. */
  children?: React.ReactNode;
  /** Appended to the class list on the group, after its own classes. */
  className?: string;
  /**
   * The value of the chosen item. Pass it together with `onValueChange` to control the group
   * from outside; leave it out and the group keeps its own state.
   */
  value?: string;
  /** The value of the item chosen to begin with, when the group keeps its own state. */
  defaultValue?: string;
  /**
   * Whether every item in the group ignores the user.
   * @default false
   */
  disabled?: boolean;
  /** Called when another item is chosen, with that item's value. */
  onValueChange?: (value: string) => void;
}

const RadioGroup = React.forwardRef<HTMLDivElement, DropdownRadioGroupProps>(function RadioGroup(
  { children, className, value, defaultValue, disabled, onValueChange, ...rest },
  ref,
) {
  return (
    <MenuBase.RadioGroup
      ref={ref}
      className={cx(styles['Dropdown-RadioGroup'], className)}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      onValueChange={onValueChange}
      {...rest}
    >
      {children}
    </MenuBase.RadioGroup>
  );
});
RadioGroup.displayName = 'Dropdown.RadioGroup';

export interface DropdownRadioItemProps {
  /** The option the item stands for. */
  children?: React.ReactNode;
  /** Appended to the class list on the item, after its own classes. */
  className?: string;
  /** The value the group takes when this item is chosen. Unique within the group. */
  value: string;
  /**
   * Whether the item ignores the user.
   * @default false
   */
  disabled?: boolean;
  /**
   * The text matched when the user types to jump to an item. Defaults to the item's own text.
   */
  label?: string;
  /**
   * Whether choosing the item closes the menu.
   * @default false
   */
  closeOnClick?: boolean;
}

const RadioItem = React.forwardRef<HTMLDivElement, DropdownRadioItemProps>(function RadioItem(
  { children, className, value, disabled, label, closeOnClick, ...rest },
  ref,
) {
  return (
    <MenuBase.RadioItem
      ref={ref}
      className={cx(styles['Dropdown-Item'], className)}
      value={value}
      disabled={disabled}
      label={label}
      closeOnClick={closeOnClick}
      {...rest}
    >
      <span className={styles['Dropdown-ItemLabel']}>{children}</span>
      <MenuBase.RadioItemIndicator className={styles['Dropdown-ItemIndicator']}>
        {CheckIcon}
      </MenuBase.RadioItemIndicator>
    </MenuBase.RadioItem>
  );
});
RadioItem.displayName = 'Dropdown.RadioItem';

export interface DropdownGroupProps {
  /** A `Dropdown.GroupLabel` and the items it names. */
  children?: React.ReactNode;
  /** Appended to the class list on the group, after its own classes. */
  className?: string;
}

const Group = React.forwardRef<HTMLDivElement, DropdownGroupProps>(function Group(
  { children, className, ...rest },
  ref,
) {
  return (
    <MenuBase.Group ref={ref} className={cx(styles['Dropdown-Group'], className)} {...rest}>
      {children}
    </MenuBase.Group>
  );
});
Group.displayName = 'Dropdown.Group';

export interface DropdownGroupLabelProps {
  /** The group's heading. */
  children?: React.ReactNode;
  /** Appended to the class list on the label, after its own classes. */
  className?: string;
}

const GroupLabel = React.forwardRef<HTMLDivElement, DropdownGroupLabelProps>(function GroupLabel(
  { children, className, ...rest },
  ref,
) {
  return (
    <MenuBase.GroupLabel
      ref={ref}
      className={cx(styles['Dropdown-GroupLabel'], className)}
      {...rest}
    >
      {children}
    </MenuBase.GroupLabel>
  );
});
GroupLabel.displayName = 'Dropdown.GroupLabel';

export interface DropdownSeparatorProps {
  /** Appended to the class list on the separator, after its own classes. */
  className?: string;
}

const Separator = React.forwardRef<HTMLDivElement, DropdownSeparatorProps>(function Separator(
  { className, ...rest },
  ref,
) {
  return (
    <MenuBase.Separator
      ref={ref}
      className={cx(styles['Dropdown-Separator'], className)}
      {...rest}
    />
  );
});
Separator.displayName = 'Dropdown.Separator';

export interface DropdownSubmenuRootProps {
  /** A `Dropdown.SubmenuTrigger` and the `Dropdown.Popup` it opens. */
  children?: React.ReactNode;
  /**
   * Whether the submenu is open. Pass it together with `onOpenChange` to control the submenu
   * from outside; leave it out and the submenu keeps its own state.
   */
  open?: boolean;
  /**
   * Whether the submenu starts open, when it keeps its own state.
   * @default false
   */
  defaultOpen?: boolean;
  /**
   * Whether the submenu ignores the user: its trigger does not open it.
   * @default false
   */
  disabled?: boolean;
  /** Called when the submenu opens or closes, with whether it is now open. */
  onOpenChange?: (open: boolean) => void;
}

const SubmenuRoot = function SubmenuRoot({
  children,
  open,
  defaultOpen,
  disabled,
  onOpenChange,
}: DropdownSubmenuRootProps) {
  return (
    <SubmenuContext.Provider value={true}>
      <MenuBase.SubmenuRoot
        open={open}
        defaultOpen={defaultOpen}
        disabled={disabled}
        onOpenChange={onOpenChange}
      >
        {children}
      </MenuBase.SubmenuRoot>
    </SubmenuContext.Provider>
  );
};
SubmenuRoot.displayName = 'Dropdown.SubmenuRoot';

export interface DropdownSubmenuTriggerProps {
  /** What the item shows. A word or two naming what the submenu holds. */
  children?: React.ReactNode;
  /** Appended to the class list on the item, after its own classes. */
  className?: string;
  /**
   * Whether the item ignores the user and leaves the submenu shut.
   * @default false
   */
  disabled?: boolean;
  /**
   * The text matched when the user types to jump to an item. Defaults to the item's own text.
   */
  label?: string;
}

const SubmenuTrigger = React.forwardRef<HTMLDivElement, DropdownSubmenuTriggerProps>(
  function SubmenuTrigger({ children, className, disabled, label, ...rest }, ref) {
    return (
      <MenuBase.SubmenuTrigger
        ref={ref}
        className={cx(styles['Dropdown-Item'], styles['Dropdown-SubmenuTrigger'], className)}
        disabled={disabled}
        label={label}
        {...rest}
      >
        <span className={styles['Dropdown-ItemLabel']}>{children}</span>
        <span className={styles['Dropdown-SubmenuIcon']}>{ChevronRightIcon}</span>
      </MenuBase.SubmenuTrigger>
    );
  },
);
SubmenuTrigger.displayName = 'Dropdown.SubmenuTrigger';

export const Dropdown = {
  Root,
  Trigger,
  Popup,
  Item,
  Icon,
  LinkItem,
  CheckboxItem,
  RadioGroup,
  RadioItem,
  Group,
  GroupLabel,
  Separator,
  SubmenuRoot,
  SubmenuTrigger,
};
