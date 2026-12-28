# Throttle

Scrolling can fire hundreds of events a second, far more than most handlers need. Write `throttle(fn, ms)`, which returns a function that limits how often `fn` runs.

The first call runs `fn` straight away, with that call's arguments. Calls in the next `ms` milliseconds are ignored. The first call after that runs `fn` straight away again, and so on.

- A call exactly `ms` after the last run is allowed.
- Ignored calls are dropped: they don't run later, and they don't make the wait any longer.
- Each call to `throttle` makes a separate function with its own limit.
- The new function returns nothing.

`ms` is a whole number from 1 to 1,000. The tests run on a pretend clock, so nobody waits: `await wait(100)` moves it on by 100 ms. `setTimeout`, `clearTimeout` and `Date.now()` all follow it.

Each test is a short piece of code that uses your function and returns a value to compare. The results show the code, what it should return and what it returned with yours.
