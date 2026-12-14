# Kth largest by selection

Given a list of integers `numbers` and a whole number `k`, return the `k`th largest value: the value that would sit in position `k`, counting from 1, if the list were sorted from largest to smallest. Repeats count separately, so in `[5,5,3]` both the 1st and the 2nd largest value are `5`.

- `[4,11,7,2,9]` with `k = 2` returns `9`.
- `[6,1,6,3]` with `k = 3` returns `3`: sorted from largest it's `6,6,3,1`.

The list holds 1 to 10,000 values, each a 32-bit signed integer, and `1 ≤ k ≤` its length. You may reorder `numbers`. Sorting the whole list passes the tests; the point is to do better, with a heap of `k` values (O(n log k)) or a selection algorithm (O(n) on average).
