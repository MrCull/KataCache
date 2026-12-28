1. An `async` function lets you write this as an ordinary loop. What does `await` do when the promise rejects?
2. `await job()` throws when the attempt fails, so put it in `try` and `catch`. In the `catch`, decide whether there's an attempt left.
3. To pause, await a promise that a timer resolves: `await new Promise((resolve) => setTimeout(resolve, ms))`. If this was the last attempt, throw the error instead of pausing.
