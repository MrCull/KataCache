# Merge overlaps

`intervals` is a list of closed ranges of integers. Each range is a pair `[start, end]` with `start ≤ end`, and it covers every integer from `start` to `end`, both included. Merge the ranges so that no two of them share an integer, and return the merged ranges sorted by `start`.

Two ranges are merged when they share at least one integer, including when one ends exactly where the next starts. `[1,4]` and `[4,6]` become `[1,6]`. Ranges with a gap between them stay apart, even a gap of one: `[1,2]` and `[3,4]` share no integer, so both stay.

- `[[11,14],[2,5],[4,7],[20,23]]` returns `[[2,7],[11,14],[20,23]]`, because `[2,5]` and `[4,7]` overlap.
- `[[5,9],[6,7]]` returns `[[5,9]]`, because `[6,7]` sits inside `[5,9]`.

The input is in any order and may hold duplicates. It holds 0 to 10,000 ranges, and every `start` and `end` is between −1,000,000,000 and 1,000,000,000. An empty list returns `[]`. You may change `intervals` and the pairs inside it. Aim for O(n log n) time.
