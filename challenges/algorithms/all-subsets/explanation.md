Sort the values, then build the subsets one size at a time, starting at size zero. For a given size, try each possible first value in increasing order. After choosing a value, fill the remaining places only from the values after it. This gives each subset once, in exactly the order required.

For example, to choose two values from `[2,5,9]`, start with `2` and try both `5` and `9` after it. Then start with `5` and take `9`. You can skip `9` as a first choice because there is no value left to pair with it.

In backtracking, copy each finished subset before undoing the last choice. In Python, `itertools.combinations` already produces this order for each size.

There are 2ⁿ subsets, and each value appears in half of them. Generating and copying them takes O(n·2ⁿ) time and output space, plus O(n) working space for the sorted values, the current subset and the recursion stack. For 12 values that's 4,096 subsets.

The tests catch these mistakes:

- Leaving out the empty subset (`empty-input` and every other case).
- Not sorting the values first, so subsets come out in input order (`unsorted-input`).
- Sorting the subsets without a comparator in JavaScript, which compares them as text, so `10` sorts before `9` (`text-order-trap`).
- Sorting by values only, without length first, which puts `[2,5]` before `[5]`.
