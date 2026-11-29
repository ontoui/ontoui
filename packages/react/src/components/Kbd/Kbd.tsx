import * as React from 'react';

import styles from './Kbd.module.css';

/**
 * Which set of key legends to render. `auto` detects Apple platforms on the client.
 */
export type KbdPlatform = 'auto' | 'apple' | 'other';

type ResolvedPlatform = 'apple' | 'other';

/**
 * A key that renders differently across platforms, or reads badly as a bare glyph.
 * `mod` is the portable "primary modifier": Command on Apple platforms, Control elsewhere.
 */
export type KbdKeyName =
  | 'mod'
  | 'meta'
  | 'ctrl'
  | 'alt'
  | 'shift'
  | 'enter'
  | 'escape'
  | 'tab'
  | 'backspace'
  | 'delete'
  | 'space'
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'home'
  | 'end'
  | 'pageup'
  | 'pagedown';

const KEYS: Record<KbdKeyName, Record<ResolvedPlatform, string>> = {
  mod: {
    apple: '⌘',
    other: 'Ctrl',
  },
  meta: {
    apple: '⌘',
    other: 'Win',
  },
  ctrl: {
    apple: '⌃',
    other: 'Ctrl',
  },
  alt: {
    apple: '⌥',
    other: 'Alt',
  },
  shift: {
    apple: '⇧',
    other: 'Shift',
  },
  enter: {
    apple: '⏎',
    other: 'Enter',
  },
  escape: {
    apple: 'Esc',
    other: 'Esc',
  },
  tab: {
    apple: '⇥',
    other: 'Tab',
  },
  backspace: {
    apple: '⌫',
    other: 'Backspace',
  },
  delete: {
    apple: '⌦',
    other: 'Del',
  },
  space: {
    apple: 'Space',
    other: 'Space',
  },
  up: {
    apple: '↑',
    other: '↑',
  },
  down: {
    apple: '↓',
    other: '↓',
  },
  left: {
    apple: '←',
    other: '←',
  },
  right: {
    apple: '→',
    other: '→',
  },
  home: {
    apple: '↖',
    other: 'Home',
  },
  end: {
    apple: '↘',
    other: 'End',
  },
  pageup: {
    apple: '⇞',
    other: 'PgUp',
  },
  pagedown: {
    apple: '⇟',
    other: 'PgDn',
  },
};

function detectPlatform(): ResolvedPlatform {
  if (typeof navigator === 'undefined') {
    return 'other';
  }
  // `navigator.platform` is deprecated but still the only synchronous signal in
  // Safari and Firefox; userAgentData covers Chromium.
  const uaData = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData;
  const source = uaData?.platform || navigator.platform || navigator.userAgent || '';
  return /mac|iphone|ipad|ipod/i.test(source) ? 'apple' : 'other';
}

// The platform cannot change while the page is open, so there is nothing to
// subscribe to. `useSyncExternalStore` is still the right hook: it reads the real
// platform during an ordinary client render (no flash in a client-only app) while
// hydrating against the server snapshot, which keeps SSR markup matching.
const subscribe = () => () => {};
const getServerSnapshot = (): ResolvedPlatform => 'other';

const PlatformContext = React.createContext<ResolvedPlatform | null>(null);

function usePlatform(platform: KbdPlatform | undefined): ResolvedPlatform {
  const inherited = React.useContext(PlatformContext);
  const detected = React.useSyncExternalStore(subscribe, detectPlatform, getServerSnapshot);

  if (platform === 'apple' || platform === 'other') {
    return platform;
  }
  if (platform === 'auto') {
    return detected;
  }
  // No explicit choice: follow the enclosing Root, or detect when there isn't one.
  return inherited ?? detected;
}

export interface KbdRootProps {
  children?: React.ReactNode;
  id?: string;
  className?: string;
  /**
   * Which key legends the nested keys render — `⌘` and `⌥` on Apple platforms,
   * `Ctrl` and `Alt` elsewhere. Pass an explicit value when you already know the
   * platform (from a User-Agent hint, say) to render it correctly on the server.
   * @default 'auto'
   */
  platform?: KbdPlatform;
}

const Root = React.forwardRef<HTMLElement, KbdRootProps>(function Root(
  { children, className, platform = 'auto', ...rest },
  ref,
) {
  const resolved = usePlatform(platform);
  const cls = [styles.Kbd, className].filter(Boolean).join(' ');

  return (
    <PlatformContext.Provider value={resolved}>
      <kbd ref={ref} className={cls} {...rest}>
        {children}
      </kbd>
    </PlatformContext.Provider>
  );
});
Root.displayName = 'Kbd.Root';

export interface KbdKeyProps {
  children?: React.ReactNode;
  className?: string;
  /**
   * Render a known key by name, picking the glyph for the current platform.
   * Use `children` instead for plain keys such as `K`.
   */
  name?: KbdKeyName;
  /**
   * Overrides the platform inherited from `Kbd.Root`.
   * @default 'auto'
   */
  platform?: KbdPlatform;
}

const Key = React.forwardRef<HTMLElement, KbdKeyProps>(function Key(
  { children, className, name, platform, ...rest },
  ref,
) {
  const resolved = usePlatform(platform);
  const cls = [styles['Kbd-Key'], className].filter(Boolean).join(' ');
  const legend = name ? KEYS[name][resolved] : undefined;

  return (
    <kbd ref={ref} className={cls} {...rest}>
      {children ?? legend}
    </kbd>
  );
});
Key.displayName = 'Kbd.Key';

export interface KbdSeparatorProps {
  children?: React.ReactNode;
  className?: string;
}

const Separator = React.forwardRef<HTMLSpanElement, KbdSeparatorProps>(function Separator(
  { children, className, ...rest },
  ref,
) {
  const cls = [styles['Kbd-Separator'], className].filter(Boolean).join(' ');

  return (
    <span ref={ref} className={cls} {...rest}>
      {children}
    </span>
  );
});
Separator.displayName = 'Kbd.Separator';

export const Kbd = {
  Root,
  Key,
  Separator,
};
