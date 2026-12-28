# Limit promises at once

Uploading 500 files at once will upset most servers, and one at a time takes all day. Write `runLimited(jobs, limit)`, which runs them a few at a time.

Each job is a function. Calling it starts the work and returns a promise.

- Start jobs in order, and never have more than `limit` unfinished at once.
- Whenever one finishes, start the next straight away. Don't wait for a whole batch.
- Resolve once they've all finished, with an array of results in the same order as `jobs`. No jobs gives `[]`.
- If a job rejects, reject straight away with its reason, and don't start any more jobs after that.

There are up to 500 jobs, and `limit` is from 1 to 100. It may be more than the number of jobs. Jobs always return a promise. Don't change `jobs`.

The tests run on a pretend clock, so nobody waits: `await wait(100)` moves it on by 100 ms. `setTimeout`, `clearTimeout` and `Date.now()` all follow it.

Each test is a short piece of code that uses your function and returns a value to compare. The results show the code, what it should return and what it returned with yours.
