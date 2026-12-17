# Next warmer day

`temperatures` lists one reading per day, in order. For each day, find how many days later the next strictly warmer reading comes. If no later day is warmer, use `0`. Return these waits as a list, one per day, in the same order.

- `[12,9,14,13,11,15]` returns `[2,1,3,2,1,0]`. Day 0 (12) waits 2 days for 14, and the last day has nothing after it.
- `[8,8,8]` returns `[0,0,0]`: an equal reading isn't warmer.

The list holds 1 to 10,000 readings, each between −100 and 100. Don't change `temperatures`. Aim for O(n) time. Checking every later day for each day is O(n²); it passes the tests, but it misses the point. In JavaScript and TypeScript, if your solution's work grows clearly faster than that, the results add a note. It doesn't change your score.
