# Exact sorted lookup

`sorted` is in strictly increasing order (no repeats). Leave the list unchanged. Return the zero-based index of `target` in `sorted`, or `-1` if it isn't there.

- `[-4,0,3,8,12]` with target `8` returns `3`.
- `[-4,0,3,8,12]` with target `5` returns `-1`.

`sorted` holds 0 to 100,000 entries. Entries and `target` are 32-bit signed integers. Aim for O(log n) time: a scan from the start passes the tests, but misses the point of the exercise.
