Every way to reach step `n` ends with either a one-step move from `n − 1` or a two-step move from `n − 2`, and those two groups don't overlap. So `ways(n) = ways(n − 1) + ways(n − 2)`, with `ways(0) = 1` and `ways(1) = 1`. These are the Fibonacci numbers, shifted by one.

Computing this top-down without remembering results repeats work exponentially: `ways(45)` makes billions of calls and hits the time limit. Either remember each result (memoisation) or build up from the bottom. The bottom-up loop needs only the previous two values: O(n) time and O(1) space.

Check the edge: for 0 steps the answer is 1, not 0.
