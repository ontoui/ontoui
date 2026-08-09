<p align="center">
  <a href="https://github.com/ontoui/ontoui">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ontoui/ontoui/main/apps/docs/public/logo.svg">
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/ontoui/ontoui/main/apps/docs/public/logo.svg">
      <img src="https://raw.githubusercontent.com/ontoui/ontoui/main/apps/docs/public/logo.svg" alt="OntoUI logo" width="300" />
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@ontoui/react"><img src="https://img.shields.io/npm/v/@ontoui/react?color=6B9FFF&label=npm" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/@ontoui/react"><img src="https://img.shields.io/npm/dm/@ontoui/react?color=6B9FFF" alt="npm downloads" /></a>
  <a href="https://github.com/ontoui/ontoui/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ontoui/ontoui?color=6B9FFF" alt="license" /></a>
  <a href="https://github.com/ontoui/ontoui/actions"><img src="https://img.shields.io/github/actions/workflow/status/ontoui/ontoui/release.yml?color=6B9FFF" alt="build status" /></a>
</p>

# OntoUI

Agent-first React component library built on top of [Base UI](https://base-ui.com) primitives.

## Installation

```bash
npm install @ontoui/react
```

Import the styles in your app entry point:

```js
import '@ontoui/react/styles.css';
```

## Usage

```tsx
import { Button } from '@ontoui/react';

export default function App() {
  return (
    <Button.Root>
      <Button.Text>Click me</Button.Text>
    </Button.Root>
  );
}
```

## Documentation

Full docs at [ontoui.com](https://ontoui.com).

## License

[MIT](LICENSE)
