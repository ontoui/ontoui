// Let `import './editor.css'` typecheck under the root tsconfig (which, unlike
// the playground, doesn't pull in vite/client's CSS-module declarations). The
// bundler turns these side-effect imports into the emitted stylesheet.

// CSS Modules resolve to a class-name map. Declared before the catch-all below
// so `*.module.css` imports get the typed map rather than the bare side effect.
declare module '*.module.css' {
  const classes: { readonly [className: string]: string };
  export default classes;
}

declare module '*.css';
