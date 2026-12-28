# Write ReturnType

Write the type `MyReturnType<F>`. `F` is the type of a function, and the result is the type that function returns.

For example, `MyReturnType<(name: string) => number>` is `number`.

- The parameters make no difference, however many there are.
- An async function returns a promise, so the result is a `Promise` type. Don't unwrap it.
- Anything that isn't a function must be a compile error. The starter's `extends` already takes care of that.

TypeScript has this built in as `ReturnType`. It's not allowed here, because the point is to write it.

Each test uses `MyReturnType` on some types and checks that the result is exactly the type shown. The last one checks that a use which makes no sense is a compile error. Nothing runs: TypeScript's own checker does the marking.
