Sort the ranges by `start`. After sorting, any range that overlaps earlier ranges overlaps the last merged range, because every earlier merged range ends before that one starts. So walk the sorted list once and keep the merged ranges in an output list. If the current range starts at or before the end of the last merged range, they share an integer, so set the last range's end to the larger of the two ends. Otherwise the current range starts a new merged range.

Sorting takes O(n log n) time and the walk takes O(n). The output takes O(n) space.

The tests catch these mistakes:

- Merging neighbours in the input order without sorting first misses ranges that overlap but aren't next to each other.
- Setting the end to the current range's end, instead of the larger end, shrinks a range when a later one sits inside it (`contained-range`).
- Comparing with `<` instead of `≤` keeps ranges that touch at one point apart (`touching-ends`).
- In JavaScript, `sort()` with no comparator compares the pairs as text, so `[10,12]` sorts before `[9,11]` (`text-sort-trap`).
