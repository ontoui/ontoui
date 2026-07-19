/**
 * `@emoji-mart/data` resolves to a large JSON file at runtime, but its bundled
 * type declarations export only interfaces — no default. Declare that default
 * so `import data from "@emoji-mart/data"` type-checks; the value is the emoji
 * database consumed by `<Picker data=… />`.
 */
declare module '@emoji-mart/data' {
  const data: unknown;
  export default data;
}
