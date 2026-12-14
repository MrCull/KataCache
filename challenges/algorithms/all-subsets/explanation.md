Sort the values, then generate every subset. With backtracking, walk the values in order and, at each one, either add it to the current subset and recurse, or skip it and recurse. When you reach the end, record a copy of the current subset. Because the values were sorted, each recorded subset is already in increasing order. Another way is to count from `0` to `2ⁿ − 1` and, for each number, take the values whose bits are set.

Then sort the subsets: by length first, and for equal lengths, by the first value where they differ. There are 2ⁿ subsets of up to `n` values each, so generating them takes O(n·2ⁿ) time and space, and sorting adds O(n²·2ⁿ) in the worst case. For 12 values that's 4,096 subsets.

Another way to get the order directly is to build the subsets of each size in turn, choosing each next value from those after the last one chosen.

The tests catch these mistakes:

- Leaving out the empty subset (`empty-input` and every other case).
- Not sorting the values first, so subsets come out in input order (`unsorted-input`).
- Sorting the subsets without a comparator in JavaScript, which compares them as text, so `10` sorts before `9` (`text-order-trap`).
- Sorting by values only, without length first, which puts `[2,5]` before `[5]`.
