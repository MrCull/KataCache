# Longest consecutive run

A consecutive run is a set of whole numbers that follow on one by one, such as `7, 8, 9, 10`. Return the length of the longest consecutive run whose numbers all appear in `numbers`. They can appear anywhere in the list, in any order. An empty list returns `0`.

- `[21,4,19,5,20,3,22]` returns `4`: `19, 20, 21, 22` are all there.
- `[6,6,7]` returns `2`: repeats don't make a run longer.

The list holds 0 to 10,000 numbers, each between −1,000,000,000 and 1,000,000,000, and may hold repeats. You may reorder `numbers`. Aim for O(n) time. Sorting first is O(n log n) and passes the tests, but it misses the point. In JavaScript and TypeScript, if your solution's work grows clearly faster than that, the results add a note. It doesn't change your score.
