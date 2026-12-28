`once` declares two variables and returns a function that uses them. That function keeps access to them after `once` has finished, which is what a **closure** is. Because each call to `once` creates fresh variables, two wrapped functions never share a result.

Take the arguments with a rest parameter (`...args`) and pass them on with spread, so it works for any number of them.

The trap is using the result itself as the "has it run?" flag, with `if (!result)` or `result ??= fn(...args)`. Both run `fn` again when the first result is falsy or missing. A separate boolean always works.
