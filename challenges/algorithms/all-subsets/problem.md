# All subsets

`numbers` holds distinct integers in any order. Return every subset of them, including the empty subset and the whole set. A list of `n` values has 2ⁿ subsets.

The tests compare your answer exactly, so return the subsets in this order:

- Inside each subset, values are in increasing order.
- Shorter subsets come before longer ones.
- Subsets of the same length are ordered by their first value, then by their second value, and so on, comparing numbers by size.

Examples:

- `[5,2,9]` returns `[[],[2],[5],[9],[2,5],[2,9],[5,9],[2,5,9]]`.
- `[]` returns `[[]]`: the empty list has one subset, the empty one.

The list holds 0 to 12 values, each between −100 and 100, with no repeats. You may change `numbers`.
