Keep a variable for the biggest value seen so far, starting with the first entry. Walk through the rest of the array and replace it whenever an entry is bigger. That's O(n) time and O(1) space. `Math.max(...numbers)` in JavaScript and TypeScript, or `numbers.Max()` with `System.Linq` in C#, also work.

Common slips: starting the running maximum at 0, which fails when every value is negative (caught by `all-negative` and `smallest-possible`), and skipping the last entry with an off-by-one loop (caught by `at-the-end`).
