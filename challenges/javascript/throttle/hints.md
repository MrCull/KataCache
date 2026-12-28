1. Each call only has to answer one question: has it been at least `ms` since `fn` last ran?
2. Keep the time of the last run in a variable inside `throttle` but outside the function it returns. `Date.now()` gives the time in milliseconds.
3. Update that time only when `fn` really runs. If ignored calls update it too, steady calls can hold `fn` back for ever. Pick a starting value that lets the first call through, such as `-Infinity`.
