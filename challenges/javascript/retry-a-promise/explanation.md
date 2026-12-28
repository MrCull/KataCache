With `async` and `await` it's a loop. Try the job. If it works, return its result, which ends the loop. If it throws and this was the last attempt, throw the error again. Otherwise wait and go round.

The details are what the tests look at:

- **`return await job()`, not `return job()`.** Inside `try`, returning the promise without awaiting it leaves before the promise has settled, so `catch` never sees the failure.
- **`attempts` counts the first call.** "Retry 3 times" and "try 3 times" differ by one, so read the statement carefully.
- **No wait after the last failure.** It would only delay the bad news.
- **The last error, not the first,** because it's the most recent word on what's wrong.

Real systems often double the wait each time (exponential backoff) and add some randomness, so that many clients don't all come back at the same moment. They also retry only errors that might go away.
