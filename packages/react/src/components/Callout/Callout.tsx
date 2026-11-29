import * as React from 'react';

import styles from './Callout.module.css';

export type CalloutColor = 'default' | 'success' | 'warning' | 'danger';

interface CalloutContextValue {
  close: () => void;
}

const CalloutContext = React.createContext<CalloutContextValue | null>(null);

export interface CalloutRootProps {
  children?: React.ReactNode;
  id?: string;
  className?: string;
  color?: CalloutColor;
  /**
   * Whether the callout is shown. Pass it together with `onOpenChange` to control the callout
   * from the outside; leave it out to let the callout close itself.
   */
  open?: boolean;
  /** Whether the callout starts out shown, when it manages its own state. */
  defaultOpen?: boolean;
  /**
   * Called with `false` when `Callout.Close` is pressed. Fires whether or not the callout
   * manages its own state, so it works as a dismissal hook as well.
   */
  onOpenChange?: (open: boolean) => void;
}

const Root = React.forwardRef<HTMLDivElement, CalloutRootProps>(function Root(
  { children, className, color = 'default', open, defaultOpen = true, onOpenChange, ...rest },
  ref,
) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isOpen = open ?? uncontrolledOpen;

  const context = React.useMemo<CalloutContextValue>(
    () => ({
      close() {
        // Only the uncontrolled callout removes itself; a controlled one waits for the caller
        // to pass the new `open`, so a dismissal can be confirmed or refused.
        if (open === undefined) {
          setUncontrolledOpen(false);
        }
        onOpenChange?.(false);
      },
    }),
    [open, onOpenChange],
  );

  const cls = [styles.Callout, styles[`Callout_color_${color}`], className]
    .filter(Boolean)
    .join(' ');

  if (!isOpen) {
    return null;
  }

  return (
    <CalloutContext.Provider value={context}>
      <div ref={ref} className={cls} {...rest}>
        {children}
      </div>
    </CalloutContext.Provider>
  );
});
Root.displayName = 'Callout.Root';

export interface CalloutIconProps {
  children?: React.ReactNode;
  className?: string;
}

const Icon = React.forwardRef<HTMLSpanElement, CalloutIconProps>(function Icon(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['Callout-Icon'], className].filter(Boolean).join(' ');

  return (
    <span ref={ref} className={cls} {...rest}>
      {children}
    </span>
  );
});
Icon.displayName = 'Callout.Icon';

export interface CalloutTextProps {
  children?: React.ReactNode;
  className?: string;
}

const Text = React.forwardRef<HTMLDivElement, CalloutTextProps>(function Text(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['Callout-Text'], className].filter(Boolean).join(' ');

  return (
    <div ref={ref} className={cls} {...rest}>
      {children}
    </div>
  );
});
Text.displayName = 'Callout.Text';

const DismissIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

export interface CalloutCloseProps {
  /** What the button shows. Defaults to a cross icon. */
  children?: React.ReactNode;
  className?: string;
  /**
   * The button's accessible name — the icon carries no text, so the button needs one.
   * Defaults to `"Dismiss"`.
   */
  'aria-label'?: string;
  /**
   * Runs before the callout closes. Calling `preventDefault` on the event keeps the callout
   * open, which is the hook for asking the reader to confirm first.
   */
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
}

const Close = React.forwardRef<HTMLButtonElement, CalloutCloseProps>(function Close(
  { children, className, 'aria-label': ariaLabel = 'Dismiss', onClick, ...rest },
  ref,
) {
  const context = React.useContext(CalloutContext);
  const cls = [styles['Callout-Close'], className].filter(Boolean).join(' ');

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (!event.defaultPrevented) {
      context?.close();
    }
  };

  return (
    <button
      ref={ref}
      type="button"
      className={cls}
      aria-label={ariaLabel}
      onClick={handleClick}
      {...rest}
    >
      {children ?? <DismissIcon />}
    </button>
  );
});
Close.displayName = 'Callout.Close';

export const Callout = {
  Root,
  Icon,
  Text,
  Close,
};
