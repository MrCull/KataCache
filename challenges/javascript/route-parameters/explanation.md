```ts
type RouteParams<Path extends string> =
  Path extends `${infer First}/${infer Rest}` ? RouteParams<First> | RouteParams<Rest>
  : Path extends `:${infer Name}` ? Name
  : never
```

The first line splits at the first `/` and handles both halves. Once a part has no `/` in it, the second line checks whether it starts with `:` and takes the name. Everything else is `never`. A union drops `never`, so `never | 'id'` is just `'id'`, and parts without a parameter vanish from the answer.

It's tempting to look for the `:` first, with `${string}:${infer Name}/${infer Rest}`. That finds a colon in the middle of a part too, so `/time/12:30` gives `30`. It also misses a parameter at the very end, unless you add another case for it. Splitting into parts first avoids both.

Combine this with a mapped type, `{ [Name in RouteParams<Path>]: string }`, and you have the `params` object a typed router passes to your handler.
