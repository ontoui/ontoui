import * as React from 'react';
import { Toast as BaseToast } from '@base-ui/react/toast';
import styles from './Toast.module.css';

export interface ToastProviderProps {
  /** The subtree that can raise toasts. Everything calling `useToastManager` lives in here. */
  children?: React.ReactNode;
  /**
   * How many toasts are shown at once. Older ones are dropped as new ones arrive.
   * @default 3
   */
  limit?: number;
  /**
   * How long a toast stays up, in milliseconds. `0` keeps it up until it is dismissed.
   * @default 5000
   */
  timeout?: number;
  /** A manager created with `Toast.createToastManager`, for raising toasts from outside React. */
  toastManager?: React.ComponentProps<typeof BaseToast.Provider>['toastManager'];
}

const Provider = function Provider({ children, limit, timeout, toastManager }: ToastProviderProps) {
  return (
    <BaseToast.Provider limit={limit} timeout={timeout} toastManager={toastManager}>
      {children}
    </BaseToast.Provider>
  );
};
Provider.displayName = 'Toast.Provider';

export interface ToastViewportProps {
  /** One `Toast.Root` per toast in the manager's list. */
  children?: React.ReactNode;
  /** Appended to the class list on the viewport's `<div>`, after the component's own classes. */
  className?: string;
}

const Viewport = React.forwardRef<HTMLDivElement, ToastViewportProps>(function Viewport(
  { children, className, ...rest },
  ref,
) {
  return (
    <BaseToast.Portal>
      <BaseToast.Viewport
        ref={ref}
        className={[styles['Toast-Viewport'], className].filter(Boolean).join(' ')}
        {...rest}
      >
        {children}
      </BaseToast.Viewport>
    </BaseToast.Portal>
  );
});
Viewport.displayName = 'Toast.Viewport';

export interface ToastRootProps {
  /** The parts of a single toast. Wrap them in a `Toast.Content`. */
  children?: React.ReactNode;
  /** Appended to the class list on the toast's `<div>`, after the component's own classes. */
  className?: string;
  /** The toast being rendered — one entry of the `toasts` array from `useToastManager`. */
  toast: React.ComponentProps<typeof BaseToast.Root>['toast'];
  /**
   * Which way the toast can be swiped away on a touch screen.
   * @default ['down', 'right']
   */
  swipeDirection?: React.ComponentProps<typeof BaseToast.Root>['swipeDirection'];
}

const Root = React.forwardRef<HTMLDivElement, ToastRootProps>(function Root(
  { children, className, toast, swipeDirection, ...rest },
  ref,
) {
  return (
    <BaseToast.Root
      ref={ref}
      toast={toast}
      swipeDirection={swipeDirection}
      className={[styles['Toast-Root'], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </BaseToast.Root>
  );
});
Root.displayName = 'Toast.Root';

export interface ToastContentProps {
  /**
   * What the toast shows — `Toast.Icon`, `Toast.Title`, `Toast.Description`, `Toast.Actions`
   * and `Toast.Close`. They are laid out by role rather than by the order they are written,
   * so the icon takes the leading column and the close button the trailing one wherever
   * they appear.
   */
  children?: React.ReactNode;
  /** Appended to the class list on the content's `<div>`, after the component's own classes. */
  className?: string;
}

const Content = React.forwardRef<HTMLDivElement, ToastContentProps>(function Content(
  { children, className, ...rest },
  ref,
) {
  return (
    <BaseToast.Content
      ref={ref}
      className={[styles['Toast-Content'], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </BaseToast.Content>
  );
});
Content.displayName = 'Toast.Content';

export interface ToastIconProps {
  /** The icon itself — an inline `<svg>` or a component from an icon library. */
  children?: React.ReactNode;
  /** Appended to the class list on the icon's `<span>`, after the component's own classes. */
  className?: string;
}

const Icon = React.forwardRef<HTMLSpanElement, ToastIconProps>(function Icon(
  { children, className, ...rest },
  ref,
) {
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={[styles['Toast-Icon'], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </span>
  );
});
Icon.displayName = 'Toast.Icon';

export interface ToastTitleProps {
  /** The headline — what happened, in a few words. */
  children?: React.ReactNode;
  /** Appended to the class list on the title's `<h2>`, after the component's own classes. */
  className?: string;
}

const Title = React.forwardRef<HTMLHeadingElement, ToastTitleProps>(function Title(
  { children, className, ...rest },
  ref,
) {
  return (
    <BaseToast.Title
      ref={ref}
      className={[styles['Toast-Title'], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </BaseToast.Title>
  );
});
Title.displayName = 'Toast.Title';

export interface ToastDescriptionProps {
  /** The detail beneath the title. */
  children?: React.ReactNode;
  /** Appended to the class list on the description's `<p>`, after the component's own classes. */
  className?: string;
}

const Description = React.forwardRef<HTMLParagraphElement, ToastDescriptionProps>(
  function Description({ children, className, ...rest }, ref) {
    return (
      <BaseToast.Description
        ref={ref}
        className={[styles['Toast-Description'], className].filter(Boolean).join(' ')}
        {...rest}
      >
        {children}
      </BaseToast.Description>
    );
  },
);
Description.displayName = 'Toast.Description';

const DismissIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

export interface ToastCloseProps {
  /** What the button shows. Defaults to a cross icon. */
  children?: React.ReactNode;
  /** Appended to the class list on the `<button>`, after the component's own classes. */
  className?: string;
  /**
   * The button's accessible name — the icon carries no text, so the button needs one.
   * @default 'Close'
   */
  'aria-label'?: string;
  /** Called when the button is activated, before the toast is dismissed. */
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
}

const Close = React.forwardRef<HTMLButtonElement, ToastCloseProps>(function Close(
  { children, className, 'aria-label': ariaLabel = 'Close', ...rest },
  ref,
) {
  return (
    <BaseToast.Close
      ref={ref}
      aria-label={ariaLabel}
      className={[styles['Toast-Close'], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children ?? <DismissIcon />}
    </BaseToast.Close>
  );
});
Close.displayName = 'Toast.Close';

export interface ToastActionsProps {
  /** The buttons — one `Toast.Action` each, written in the order they should read. */
  children?: React.ReactNode;
  /** Appended to the class list on the row's `<div>`, after the component's own classes. */
  className?: string;
}

const Actions = React.forwardRef<HTMLDivElement, ToastActionsProps>(function Actions(
  { children, className, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      className={[styles['Toast-Actions'], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
});
Actions.displayName = 'Toast.Actions';

export type ToastActionVariant = 'primary' | 'secondary';

export interface ToastActionProps {
  /** The button's label. An action with no label renders nothing. */
  children?: React.ReactNode;
  /** Appended to the class list on the `<button>`, after the component's own classes. */
  className?: string;
  /**
   * How much weight the action carries. `primary` is the one thing the toast is asking for;
   * `secondary` is for anything standing alongside it.
   * @default 'secondary'
   */
  variant?: ToastActionVariant;
  /**
   * Whether the button is disabled. A disabled action ignores clicks and is skipped by the
   * tab order.
   * @default false
   */
  disabled?: boolean;
  /** Called when the button is activated. Dismiss the toast yourself if the action should. */
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
}

const Action = React.forwardRef<HTMLButtonElement, ToastActionProps>(function Action(
  { children, className, variant = 'secondary', ...rest },
  ref,
) {
  const cls = [styles['Toast-Action'], styles[`Toast-Action_variant_${variant}`], className]
    .filter(Boolean)
    .join(' ');

  return (
    <BaseToast.Action ref={ref} className={cls} {...rest}>
      {children}
    </BaseToast.Action>
  );
});
Action.displayName = 'Toast.Action';

export const Toast = {
  Provider,
  Viewport,
  Root,
  Content,
  Icon,
  Title,
  Description,
  Actions,
  Action,
  Close,
  useToastManager: BaseToast.useToastManager,
  createToastManager: BaseToast.createToastManager,
};
