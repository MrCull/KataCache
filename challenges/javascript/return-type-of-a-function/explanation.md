```ts
type MyReturnType<F extends (...args: any[]) => unknown> =
  F extends (...args: any[]) => infer R ? R : never
```

A conditional type compares `F` with a pattern. `infer R` marks a gap in the pattern, and TypeScript fills it in from `F`. The `never` branch is there because the syntax needs one. The constraint on `F` has already ruled out anything that isn't a function.

The parameters are `any[]` for a reason. With `unknown[]`, a function like `(name: string) => number` doesn't match, because it can't accept just any argument. With `()`, only functions that can be called with nothing match.

This is how you name a type that a library doesn't export: `ReturnType<typeof createStore>` gives you the store's type from the function that makes it.
