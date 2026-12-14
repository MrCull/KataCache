Put every number in a set. A number `x` starts a run exactly when `x − 1` isn't in the set. For each such start, count up through `x + 1`, `x + 2`, … while they're in the set, and keep the longest count.

Each number is looked at once in the outer loop and counted at most once as part of the run it belongs to, so it's O(n) time and O(n) space. Skipping numbers that aren't starts is what keeps it linear: counting up from every number would be O(n²) on a long run.

Sorting also works: walk the sorted list, extend the run when a number is one more than the last, ignore a number equal to the last, and start again otherwise. That's O(n log n).

The tests catch these mistakes:

- After sorting, treating a repeat as breaking the run (`repeats-inside-run`).
- Only counting runs that appear next to each other in the input order (`out-of-order`).
- In JavaScript, `sort()` with no comparator orders numbers as text, so `10` sorts before `9` (`text-sort-trap`).
- Returning `1` for an empty list (`empty`).
