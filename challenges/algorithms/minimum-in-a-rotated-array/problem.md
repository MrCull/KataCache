# Minimum in a rotated array

`numbers` was a list of distinct integers in increasing order, and then it was rotated: some number of values, possibly none, were moved from the front to the back, keeping their order. For example `[2,5,8,13,21]` rotated by 2 becomes `[8,13,21,2,5]`. Return the smallest value.

- `[8,13,21,2,5]` returns `2`.
- `[-6,-1,4]` returns `-6`: a rotation by 0 leaves the list sorted.

The list holds 1 to 10,000 distinct 32-bit signed integers. Don't change `numbers`. Aim for O(log n) time. A scan of every value passes the tests, but it misses the point.
