# Debounce

A search box shouldn't look anything up on every key press. It should wait until you pause. Write `debounce(fn, ms)`, which returns a function that does the waiting.

Each call to the new function starts a wait of `ms` milliseconds, and cancels any wait already going. When a wait finishes, `fn` is called once, with the arguments of the latest call.

- Nothing runs straight away, not even on the first call.
- After `fn` has run, the next call starts again from the beginning.
- Each call to `debounce` makes a separate function with its own wait.
- The new function returns nothing.

`ms` is a whole number from 1 to 1,000. The tests run on a pretend clock, so nobody waits: `await wait(100)` moves it on by 100 ms. `setTimeout`, `clearTimeout` and `Date.now()` all follow it.

Each test is a short piece of code that uses your function and returns a value to compare. The results show the code, what it should return and what it returned with yours.
