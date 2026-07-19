import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Dev-only config for the visual testing playground. The dev server's root is
// this folder (set via `vite playground` in package.json), and it imports the
// library directly from ../src so edits hot-reload. The production library
// build lives in ../vite.config.ts instead.
export default defineConfig({
  plugins: [react()],
  // Keep a single copy of each ProseMirror package so prosemirror-image-plugin
  // shares our `prosemirror-view` (avoids duplicate `DecorationSet` classes).
  resolve: {
    dedupe: ['prosemirror-model', 'prosemirror-state', 'prosemirror-view', 'prosemirror-transform'],
  },
  server: {
    open: true,
  },
});
