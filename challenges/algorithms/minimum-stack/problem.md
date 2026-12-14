# Minimum stack

Write a class `MinimumStack`: a stack of integers that can also tell you its smallest value at any moment.

- `new MinimumStack()` creates an empty stack.
- `push(value)` puts `value` on top.
- `pop()` removes the top value and returns it.
- `peek()` returns the top value without removing it.
- `minimum()` returns the smallest value on the stack.

Aim for O(1) time in every method, so `minimum` doesn't scan the stack. The tests can't tell, so a scan passes, but it misses the point.

Each test creates one stack and calls its methods in order. The results table shows every call with what it should return (`push` returns nothing).

- After `push(5)`, `push(3)` and `push(7)`, `minimum()` is `3`. After one `pop()` (which returns `7`) it's still `3`, and after another (which returns `3`) it's `5`.
- The same value can be pushed more than once: after `push(2)`, `push(2)` and one `pop()`, `minimum()` is still `2`.

Values are any 32-bit integers. `pop`, `peek` and `minimum` are only called when the stack isn't empty. A test makes up to 5,000 calls.
