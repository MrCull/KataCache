# Kth largest in a stream

Write a class `KthLargestTracker` that watches numbers arrive one at a time and always knows the `k`th largest of all the numbers so far.

- `new KthLargestTracker(k, values)` starts tracking with the numbers in `values` already seen.
- `add(value)` adds one more number and returns the `k`th largest of all the numbers seen so far, including `values`.

Repeated numbers count separately: in `[5, 5, 1]` the largest is `5`, the 2nd largest is also `5`, and the 3rd largest is `1`.

Each test creates one tracker and calls `add` in order. The results table shows every call with what it should return.

- With `k = 3` and `values = [6, 11, 2, 9]`: `add(5)` returns `6` (the numbers are 11, 9, 6, 5, 2), `add(10)` returns `9`, and `add(12)` returns `10`.

`k` is 1 to 1,000. `values` holds 0 to 10,000 numbers, and after every `add` at least `k` numbers have been seen. Numbers are signed 32-bit integers. Leave `values` unchanged. A test makes up to 5,000 calls. Aim for O(log k) time per `add`. Sorting everything on each call passes the tests, but misses the point.
