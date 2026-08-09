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

interface KeyLegend {
  /** What a sighted user sees. */
  glyph: string;
  /** What a screen reader announces, since most of the glyphs above read as nonsense. */
  label: string;
}

const KEYS: Record<KbdKeyName, Record<ResolvedPlatform, KeyLegend>> = {
  mod: {
    apple: { glyph: '⌘', label: 'Command' },
    other: { glyph: 'Ctrl', label: 'Control' },
  },
  meta: {
    apple: { glyph: '⌘', label: 'Command' },
    other: { glyph: 'Win', label: 'Windows' },
  },
  ctrl: {
    apple: { glyph: '⌃', label: 'Control' },
    other: { glyph: 'Ctrl', label: 'Control' },
  },
  alt: {
    apple: { glyph: '⌥', label: 'Option' },
    other: { glyph: 'Alt', label: 'Alt' },
  },
  shift: {
    apple: { glyph: '⇧', label: 'Shift' },
    other: { glyph: 'Shift', label: 'Shift' },
  },
  enter: {
    apple: { glyph: '⏎', label: 'Enter' },
    other: { glyph: 'Enter', label: 'Enter' },
  },
  escape: {
    apple: { glyph: 'Esc', label: 'Escape' },
    other: { glyph: 'Esc', label: 'Escape' },
  },
  tab: {
    apple: { glyph: '⇥', label: 'Tab' },
    other: { glyph: 'Tab', label: 'Tab' },
  },
  backspace: {
    apple: { glyph: '⌫', label: 'Backspace' },
    other: { glyph: 'Backspace', label: 'Backspace' },
  },
  delete: {
    apple: { glyph: '⌦', label: 'Delete' },
    other: { glyph: 'Del', label: 'Delete' },
  },
  space: {
    apple: { glyph: 'Space', label: 'Space' },
    other: { glyph: 'Space', label: 'Space' },
  },
  up: {
    apple: { glyph: '↑', label: 'Up Arrow' },
    other: { glyph: '↑', label: 'Up Arrow' },
  },
  down: {
    apple: { glyph: '↓', label: 'Down Arrow' },
    other: { glyph: '↓', label: 'Down Arrow' },
  },
  left: {
    apple: { glyph: '←', label: 'Left Arrow' },
    other: { glyph: '←', label: 'Left Arrow' },
  },
  right: {
    apple: { glyph: '→', label: 'Right Arrow' },
    other: { glyph: '→', label: 'Right Arrow' },
  },
  home: {
    apple: { glyph: '↖', label: 'Home' },
    other: { glyph: 'Home', label: 'Home' },
  },
  end: {
    apple: { glyph: '↘', label: 'End' },
    other: { glyph: 'End', label: 'End' },
  },
  pageup: {
    apple: { glyph: '⇞', label: 'Page Up' },
    other: { glyph: 'PgUp', label: 'Page Up' },
  },
  pagedown: {
    apple: { glyph: '⇟', label: 'Page Down' },
    other: { glyph: 'PgDn', label: 'Page Down' },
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
  /** Accessible name for the whole combination. Overrides the names of the nested keys. */
  'aria-label'?: string;
  role?: string;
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
   * Render a known key by name, picking the glyph for the current platform and
   * announcing it in words. Use `children` instead for plain keys such as `K`.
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

  // Without a name there is nothing to translate — render the content as given so
  // plain keys stay a single text node.
  if (!legend) {
    return (
      <kbd ref={ref} className={cls} {...rest}>
        {children}
      </kbd>
    );
  }

  return (
    <kbd ref={ref} className={cls} {...rest}>
      <span aria-hidden="true">{children ?? legend.glyph}</span>
      {/* `<kbd>` has no ARIA role, so aria-label on it is unreliable; visually
          hidden text is. The trailing space keeps adjacent keys from being
          announced as one run-together word. */}
      <span className={styles['Kbd-Label']}>{`${legend.label} `}</span>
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
    <span ref={ref} className={cls} aria-hidden="true" {...rest}>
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
