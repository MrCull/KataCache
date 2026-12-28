# Make everything optional

To update some settings you only want to pass the ones that change, even when they're nested. Write the type `DeepPartial<T>`, which makes every property of `T` optional, and every property of the objects inside it, at any depth.

For example, `DeepPartial<{ font: { size: number } }>` is `{ font?: { size?: number } }`.

- Arrays and functions are left exactly as they are, including any objects inside an array. A list is replaced as a whole, never partly updated.
- `string`, `number` and other simple types are left as they are.
- `readonly` properties stay `readonly`.

The built-in `Partial` only goes one level down. It's not allowed here, because the point is to write the whole thing.

Each test uses `DeepPartial` on some types and checks that the result is exactly the type shown. Nothing runs: TypeScript's own checker does the marking.
