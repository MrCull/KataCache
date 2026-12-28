# Write Pick

Write the type `MyPick<T, K>`. It's an object type with only the properties of `T` that are named in `K`, each with the same type as in `T`.

For example, `MyPick<{ id: number; name: string }, 'id'>` is `{ id: number }`.

- `K` is one property name or a union of several, such as `'id' | 'name'`.
- A property that's optional or `readonly` in `T` stays that way.
- A name that isn't in `T` must be a compile error. The starter's `K extends keyof T` already takes care of that.

TypeScript has this built in as `Pick`. It's not allowed here, and neither is `Omit`, because the point is to write it.

Each test uses `MyPick` on some types and checks that the result is exactly the type shown. The last one checks that a use which makes no sense is a compile error. Nothing runs: TypeScript's own checker does the marking.
