Quickselect looks for index `k − 1` in descending order. Pick a random pivot from the current range. Split that range in place, with larger values before `left`, equal values from `left` to `right`, and smaller values after `right`.

During the split, `i` points at the first unchecked value. Swap a larger value to the left and advance both `left` and `i`. Swap a smaller value to the right and decrease `right`. Keep `i` where it is in that case, because the value swapped in from the right still needs checking. For an equal value, just advance `i`.

If the target index lies in the equal block, return the pivot. Otherwise search only the side containing the target. The target index stays fixed because the blocks are already in the right order relative to each other. A random pivot gives O(n) expected time, though a run of poor pivots can take O(n²). The loop uses O(1) extra space.

Splitting three ways matters when many values are equal. A split that puts every other copy on one side can discard just one value per round.

A min-heap is the other standard answer. Push each value, and when the heap holds more than `k` values, remove the smallest. The heap ends up with the `k` largest values, and its smallest is the answer. That's O(n log k) time and O(k) space. Java provides `PriorityQueue` and Python provides `heapq`.

Sorting from largest to smallest and taking index `k − 1` is O(n log n), which is fine for these sizes.

The tests catch these mistakes:

- Removing repeats first, so `[6,1,6,3]` with `k = 3` gives `1` (`repeats-count`).
- Using index `k` instead of `k − 1` after sorting (`k-is-length` reads past the end of the list).
- In JavaScript, `sort()` with no comparator compares numbers as text, so `10` sorts before `9` (`text-sort-trap`).
- Sorting from smallest to largest and taking index `k − 1`, which finds the `k`th smallest.
