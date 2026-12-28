# Run only once

Write `once(fn)`. It returns a new function. The first time the new function is called, it calls `fn` with the same arguments and returns its result. Every later call returns that first result again, without calling `fn`, whatever the arguments.

- The first result counts even if it's `0`, `false`, `null` or `undefined`.
- Don't call `fn` until the new function is called.
- Each call to `once` makes a separate function with its own memory.

`fn` takes any number of arguments and never throws.

This is a useful guard for setup code, such as opening a connection. Each test is a short piece of code that uses your function and returns a value to compare. The results show the code, what it should return and what it returned with yours.
