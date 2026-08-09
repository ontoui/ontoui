import * as React from 'react';
import { render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { Kbd } from './Kbd';

/** jsdom reports a Linux-ish platform, so pin it explicitly per test. */
function setPlatform(value: string) {
  Object.defineProperty(window.navigator, 'platform', { value, configurable: true });
}

/**
 * A named key draws its glyph for sighted users and follows it with a visually
 * hidden spoken label, so its text content is the two concatenated: `⌘Command`.
 * Asserting on the pair keeps both halves covered, and reads unambiguously for
 * keys such as `alt` that spell their label the same way they draw it.
 */
function legendOf(testId: string) {
  return screen.getByTestId(testId).textContent?.trim();
}

describe('Kbd', () => {
  const originalPlatform = window.navigator.platform;

  afterEach(() => {
    setPlatform(originalPlatform);
  });

  it('renders its keys', () => {
    render(
      <Kbd.Root>
        <Kbd.Key>⌘</Kbd.Key>
        <Kbd.Key>K</Kbd.Key>
      </Kbd.Root>,
    );
    expect(screen.getByText('⌘')).toBeInTheDocument();
    expect(screen.getByText('K')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    render(
      <Kbd.Root className="custom" data-testid="kbd">
        <Kbd.Key>Esc</Kbd.Key>
      </Kbd.Root>,
    );
    expect(screen.getByTestId('kbd')).toHaveClass('Kbd', 'custom');
  });

  it('applies id', () => {
    render(
      <Kbd.Root id="save-shortcut" data-testid="kbd">
        <Kbd.Key>Esc</Kbd.Key>
      </Kbd.Root>,
    );
    expect(screen.getByTestId('kbd')).toHaveAttribute('id', 'save-shortcut');
  });

  it('renders the root and keys as <kbd> elements', () => {
    render(
      <Kbd.Root data-testid="kbd">
        <Kbd.Key data-testid="key">K</Kbd.Key>
      </Kbd.Root>,
    );
    expect(screen.getByTestId('kbd').tagName).toBe('KBD');
    expect(screen.getByTestId('key').tagName).toBe('KBD');
  });

  it('renders a separator hidden from screen readers', () => {
    render(
      <Kbd.Root>
        <Kbd.Key>⌘</Kbd.Key>
        <Kbd.Separator data-testid="separator">+</Kbd.Separator>
        <Kbd.Key>K</Kbd.Key>
      </Kbd.Root>,
    );
    const separator = screen.getByTestId('separator');
    expect(separator).toHaveClass('Kbd-Separator');
    expect(separator).toHaveAttribute('aria-hidden', 'true');
  });

  it('names a symbol combination through role and aria-label', () => {
    render(
      <Kbd.Root role="img" aria-label="Command K">
        <Kbd.Key>⌘</Kbd.Key>
        <Kbd.Key>K</Kbd.Key>
      </Kbd.Root>,
    );
    expect(screen.getByRole('img', { name: 'Command K' })).toBeInTheDocument();
  });

  it('forwards refs', () => {
    const rootRef = React.createRef<HTMLElement>();
    const keyRef = React.createRef<HTMLElement>();
    const separatorRef = React.createRef<HTMLSpanElement>();

    render(
      <Kbd.Root ref={rootRef}>
        <Kbd.Key ref={keyRef}>⌘</Kbd.Key>
        <Kbd.Separator ref={separatorRef}>+</Kbd.Separator>
        <Kbd.Key>K</Kbd.Key>
      </Kbd.Root>,
    );

    expect(rootRef.current?.tagName).toBe('KBD');
    expect(keyRef.current?.tagName).toBe('KBD');
    expect(separatorRef.current).toBeInstanceOf(HTMLSpanElement);
  });

  describe('named keys', () => {
    it('renders Apple glyphs when the platform is apple', () => {
      render(
        <Kbd.Root platform="apple">
          <Kbd.Key name="mod" data-testid="mod" />
          <Kbd.Key name="alt" data-testid="alt" />
          <Kbd.Key name="backspace" data-testid="backspace" />
        </Kbd.Root>,
      );
      expect(legendOf('mod')).toBe('⌘Command');
      expect(legendOf('alt')).toBe('⌥Option');
      expect(legendOf('backspace')).toBe('⌫Backspace');
    });

    it('renders word legends when the platform is other', () => {
      render(
        <Kbd.Root platform="other">
          <Kbd.Key name="mod" data-testid="mod" />
          <Kbd.Key name="alt" data-testid="alt" />
          <Kbd.Key name="delete" data-testid="delete" />
        </Kbd.Root>,
      );
      expect(legendOf('mod')).toBe('CtrlControl');
      expect(legendOf('alt')).toBe('AltAlt');
      expect(legendOf('delete')).toBe('DelDelete');
    });

    it('hides the glyph from screen readers and exposes the label', () => {
      render(
        <Kbd.Root platform="apple">
          <Kbd.Key name="mod" />
        </Kbd.Root>,
      );
      expect(screen.getByText('⌘')).toHaveAttribute('aria-hidden', 'true');

      const label = screen.getByText('Command');
      expect(label).toHaveClass('Kbd-Label');
      expect(label).not.toHaveAttribute('aria-hidden');
    });

    it('keeps the name label when children override the glyph', () => {
      render(
        <Kbd.Root platform="apple">
          <Kbd.Key name="mod" data-testid="key">
            Cmd
          </Kbd.Key>
        </Kbd.Root>,
      );
      expect(legendOf('key')).toBe('CmdCommand');
      expect(screen.getByText('Cmd')).toHaveAttribute('aria-hidden', 'true');
    });

    it('renders no hidden label for a plain key', () => {
      render(
        <Kbd.Root platform="apple">
          <Kbd.Key data-testid="key">K</Kbd.Key>
        </Kbd.Root>,
      );
      expect(legendOf('key')).toBe('K');
      expect(screen.queryByText('K')).not.toHaveClass('Kbd-Label');
    });

    it('renders the same markup shape on both platforms', () => {
      const { rerender } = render(
        <Kbd.Root platform="apple">
          <Kbd.Key name="shift" data-testid="key" />
        </Kbd.Root>,
      );
      expect(legendOf('key')).toBe('⇧Shift');

      rerender(
        <Kbd.Root platform="other">
          <Kbd.Key name="shift" data-testid="key" />
        </Kbd.Root>,
      );
      expect(legendOf('key')).toBe('ShiftShift');
    });
  });

  describe('platform resolution', () => {
    it('detects Apple platforms automatically', () => {
      setPlatform('MacIntel');
      render(
        <Kbd.Root>
          <Kbd.Key name="mod" data-testid="key" />
        </Kbd.Root>,
      );
      expect(legendOf('key')).toBe('⌘Command');
    });

    it('falls back to word legends off Apple platforms', () => {
      setPlatform('Win32');
      render(
        <Kbd.Root>
          <Kbd.Key name="mod" data-testid="key" />
        </Kbd.Root>,
      );
      expect(legendOf('key')).toBe('CtrlControl');
    });

    it('inherits the platform from the root', () => {
      setPlatform('Win32');
      render(
        <Kbd.Root platform="apple">
          <Kbd.Key name="mod" data-testid="key" />
        </Kbd.Root>,
      );
      expect(legendOf('key')).toBe('⌘Command');
    });

    it('lets a key override the root', () => {
      render(
        <Kbd.Root platform="apple">
          <Kbd.Key name="mod" platform="other" data-testid="key" />
        </Kbd.Root>,
      );
      expect(legendOf('key')).toBe('CtrlControl');
    });

    it('detects for itself when rendered outside a root', () => {
      setPlatform('MacIntel');
      render(<Kbd.Key name="mod" data-testid="key" />);
      expect(legendOf('key')).toBe('⌘Command');
    });

    it('prefers userAgentData when available', () => {
      setPlatform('');
      Object.defineProperty(window.navigator, 'userAgentData', {
        value: { platform: 'macOS' },
        configurable: true,
      });

      render(<Kbd.Key name="mod" data-testid="key" />);
      expect(legendOf('key')).toBe('⌘Command');

      Reflect.deleteProperty(window.navigator, 'userAgentData');
    });

    it('hydrates an Apple client against non-Apple server markup without a mismatch', async () => {
      setPlatform('MacIntel');
      const ui = (
        <Kbd.Root>
          <Kbd.Key name="mod" />
        </Kbd.Root>
      );

      // The server cannot know the platform, so it renders the portable legend.
      // (`renderToString` returns an HTML string, not a Testing Library render
      // result, so the naming convention for those does not apply.)
      // eslint-disable-next-line testing-library/render-result-naming-convention
      const markup = renderToString(ui);
      expect(markup).toContain('Ctrl');
      expect(markup).not.toContain('⌘');

      const container = document.createElement('div');
      container.innerHTML = markup;
      document.body.appendChild(container);

      // React reports hydration mismatches through onRecoverableError, not
      // console.error — spying on the console here would assert nothing.
      const recoverable: unknown[] = [];
      await React.act(async () => {
        hydrateRoot(container, ui, {
          onRecoverableError: (error) => recoverable.push(error),
        });
      });

      expect(recoverable).toEqual([]);
      // ...then corrects itself to the real platform once hydrated.
      expect(within(container).getByText('⌘')).toBeInTheDocument();

      container.remove();
    });
  });
});
