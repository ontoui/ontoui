// jsdom lacks APIs that prosemirror-image-plugin's image node view relies on
// (resize handles observe their element). Provide harmless no-op shims so the
// node view can mount during tests.
class ResizeObserverShim {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

globalThis.ResizeObserver ??= ResizeObserverShim as unknown as typeof ResizeObserver;
