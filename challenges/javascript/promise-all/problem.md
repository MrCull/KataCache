# Write Promise.all

Write `promiseAll(values)`, which does the job of `Promise.all`. It takes an array of promises and returns one promise for all their results.

- It resolves once every promise has resolved, with an array of results in the same order as `values`, whichever finished first.
- If any promise rejects, it rejects **straight away** with that reason, without waiting for the others. Only the first rejection counts.
- An entry that isn't a promise counts as already resolved with that value.
- An empty array resolves with `[]`.

`values` has up to 1,000 entries. Don't change it. `Promise.all` is switched off here, because the point is to write it.

The tests run on a pretend clock, so nobody waits: `await wait(100)` moves it on by 100 ms. `setTimeout`, `clearTimeout` and `Date.now()` all follow it.

Each test is a short piece of code that uses your function and returns a value to compare. The results show the code, what it should return and what it returned with yours. In some, `later(ms, value)` is a promise that resolves after `ms`.
