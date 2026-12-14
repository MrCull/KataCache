Quickselect finds one position without sorting everything. Pick a pivot and split the range into values larger than it, equal to it and smaller than it. If the `k`th position falls among the larger values, carry on in that part only; if it falls among the equal values, the pivot is the answer; otherwise carry on among the smaller values, with `k` reduced by the number of values you skipped. Each round keeps only one side, so on average the work halves each time and the total is O(n). A bad run of pivots can make it O(n²). It needs O(1) extra space if you partition in place.

Splitting three ways matters when many values are equal. A two-way split around a pivot that equals most of the list barely shrinks the range.

A min-heap is the other standard answer. Push each value, and when the heap holds more than `k` values, remove the smallest. The heap ends up with the `k` largest values, and its smallest is the answer. That's O(n log k) time and O(k) space. C# has `PriorityQueue`; in JavaScript or TypeScript you write a small heap yourself.

Sorting from largest to smallest and taking index `k − 1` is O(n log n), which is fine for these sizes.

The tests catch these mistakes:

- Removing repeats first, so `[6,1,6,3]` with `k = 3` gives `1` (`repeats-count`).
- Using index `k` instead of `k − 1` after sorting (`k-is-length` reads past the end of the list).
- In JavaScript, `sort()` with no comparator compares numbers as text, so `10` sorts before `9` (`text-sort-trap`).
- Sorting from smallest to largest and taking index `k − 1`, which finds the `k`th smallest.
