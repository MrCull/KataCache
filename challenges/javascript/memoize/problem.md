# Remember past results

Write `memoize(fn)`. It returns a function that gives the same answers as `fn`, but calls `fn` only once for each different set of arguments. After that it returns the saved result.

- Two calls match when they have the same number of arguments, with the same values and types, in the same order. `f(1)` and `f('1')` are different calls, and so are `f(1, 2)` and `f(2, 1)`.
- Any result can be saved, including `0`, `false`, `null` and `undefined`.
- If `fn` throws, let the error through and don't save anything, so the next matching call tries again.
- Each call to `memoize` makes a separate function with its own saved results.

Arguments are strings, booleans, `null` and whole numbers within ±1,000,000. A call has up to 10 of them, and may have none. A test makes up to 2,000 calls.

Each test is a short piece of code that uses your function and returns a value to compare. The results show the code, what it should return and what it returned with yours.
