/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import { resolve } from 'path';
import { readFileSync } from 'fs';

const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf-8'));

// Externalize every peer + runtime dependency so they are not bundled into the
// library and stay deduplicated in the consumer's app. As the editor grows new
// third-party deps, add them to `dependencies` (or `peerDependencies`) in
// package.json and they are externalized automatically — no edits needed here.
const externalPackages = [
  ...Object.keys(pkg.peerDependencies ?? {}),
  ...Object.keys(pkg.dependencies ?? {}),
];

const external = (id: string) =>
  externalPackages.some((dep) => id === dep || id.startsWith(`${dep}/`));

export default defineConfig({
  plugins: [
    react(),
    dts({
      include: ['src'],
      rollupTypes: true,
    }),
  ],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      formats: ['es', 'cjs'],
      fileName: (format) => `index.${format === 'es' ? 'js' : 'cjs'}`,
      cssFileName: 'react-text-editor',
    },
    rollupOptions: {
      external,
    },
    cssMinify: true,
  },
  // Keep a single copy of each ProseMirror package across the dependency graph
  // so prosemirror-image-plugin shares our `prosemirror-view` (otherwise it
  // pulls in a duplicate `DecorationSet` class and node views break).
  resolve: {
    dedupe: ['prosemirror-model', 'prosemirror-state', 'prosemirror-view', 'prosemirror-transform'],
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./test/setup.ts'],
  },
});
