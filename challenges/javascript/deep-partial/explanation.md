```ts
type DeepPartial<T> =
  T extends ((...args: any[]) => unknown) | readonly unknown[] ? T
  : T extends object ? { [K in keyof T]?: DeepPartial<T[K]> }
  : T
```

There are two ideas here. The mapped type `{ [K in keyof T]?: … }` makes one level optional. Using `DeepPartial` on each property's type repeats it for the next level, and the recursion stops at anything that isn't an object.

The order of the questions matters, because arrays and functions are objects too. Asking about `object` first maps over an array's items, and turns a function into `{}`. Use `readonly unknown[]` in the test, because it matches both ordinary and `readonly` arrays.

A union such as `{ size: number } | null` works without extra effort: a conditional type on a plain type parameter looks at each member of a union separately.
