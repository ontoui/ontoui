# @ontoui/react-text-editor

A rich text editor for React, built on top of ProseMirror and [`@ontoui/react`](../react).

This package is isolated from `@ontoui/react` so its heavier third-party
dependencies (rich-text engine, etc.) stay out of the core component library.
`@ontoui/react` is consumed as a **peer dependency** for primitives like
buttons, modals, and popovers.

> Status: **scaffold only.** The editor itself is not implemented yet — the
> current `TextEditor` export is a placeholder used to validate the package
> wiring (build, types, styles, tests).

## Install

```sh
pnpm add @ontoui/react-text-editor @ontoui/react react react-dom
```

## Usage

`styles.css` is the only stylesheet to import — the ProseMirror plugin styles
the editor depends on are bundled into it.

```tsx
import { TextEditor } from '@ontoui/react-text-editor';
import '@ontoui/react/styles.css';
import '@ontoui/react-text-editor/styles.css';

export function App() {
  return <TextEditor placeholder="Start writing…" />;
}
```

## Development

Run from the monorepo root (Turbo builds `@ontoui/react` first):

```sh
pnpm turbo run build --filter=@ontoui/react-text-editor
pnpm turbo run test  --filter=@ontoui/react-text-editor
```

### Adding third-party dependencies

Add the editor's runtime libraries to `dependencies` (or `peerDependencies`) in
`package.json`. The Vite build externalizes everything listed there
automatically, so they are not bundled and stay deduplicated in the consumer's
app — no changes to `vite.config.ts` are required.
