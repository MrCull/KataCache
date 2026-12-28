# Retry a failed job

Networks fail for a moment and then recover. Write `retry(job, attempts, ms)`. It calls `job()`, which returns a promise, and calls it again if that promise rejects.

- As soon as an attempt succeeds, resolve with its result and don't call `job` again.
- After a failure, wait `ms` milliseconds before the next attempt.
- Call `job` at most `attempts` times in all, counting the first. If the last one fails too, reject straight away with **its** error, without another wait.

`attempts` is from 1 to 10 and `ms` is from 0 to 1,000. `job` always returns a promise.

The tests run on a pretend clock, so nobody waits: `await wait(100)` moves it on by 100 ms. `setTimeout`, `clearTimeout` and `Date.now()` all follow it.

Each test is a short piece of code that uses your function and returns a value to compare. The results show the code, what it should return and what it returned with yours.
