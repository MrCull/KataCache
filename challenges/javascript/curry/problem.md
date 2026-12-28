# Curry a function

Write `curry(fn)`. It returns a function that collects arguments over as many calls as it takes, then calls `fn` once it has enough.

With `add = curry((a, b, c) => a + b + c)`, all of these give `6`: `add(1)(2)(3)`, `add(1, 2)(3)`, `add(1)(2, 3)` and `add(1, 2, 3)`.

- "Enough" is the number of parameters `fn` declares, which is `fn.length`.
- Until then, each call returns another function that waits for the rest. A call with no arguments changes nothing.
- Every partly filled function can be used again and again. Using it once must not affect the next use.

`fn` declares 1 to 6 parameters, with no defaults or rest parameters. The tests never pass more arguments than it needs.

Each test is a short piece of code that uses your function and returns a value to compare. The results show the code, what it should return and what it returned with yours.
