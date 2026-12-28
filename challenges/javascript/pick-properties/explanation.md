```ts
type MyPick<T, K extends keyof T> = { [P in K]: T[P] }
```

`[P in K]` goes through the names in `K` one at a time, and `T[P]` looks up each one's type. `keyof T` is the union of all of `T`'s property names, so `K extends keyof T` refuses a name that isn't there.

Optional and `readonly` marks carry over because TypeScript can see that `K` comes from `keyof T`. It treats the result as a copy of part of `T` and keeps the marks. That stops working if you write the loop another way, such as `[P in string & K]`.

Looping over `keyof T` instead of `K` copies the whole of `T`, which is the usual first slip. Writing `K` where `T[P]` belongs gives each property its name as its type.
