An inner function, `collect(args)`, holds the arguments so far. If there are at least `fn.length` of them it calls `fn(...args)`. Otherwise it returns a function that takes more and calls `collect([...args, ...more])`. The recursion ends because every useful call brings it closer to `fn.length`.

The important part is building a **new** array at each step. If every step pushes to one shared array, `const addOne = add(1)` works the first time and then breaks, because the arguments from that use are still there.

Currying is handy for turning a general function into a specific one, such as `const inPounds = format('£')`, and passing it to `map`. `fn.length` counts only the parameters before the first default or rest parameter, which is why the statement rules those out.
