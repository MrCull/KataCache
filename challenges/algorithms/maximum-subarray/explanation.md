Walk the list once and keep the best sum of a run that ends at the current position. At each value, the best run ending here either extends the run ending just before, or starts again from this value alone, whichever is larger: `current = max(value, current + value)`. Track the largest `current` seen. This is Kadane's algorithm, and it's O(n) time and O(1) space.

Another way to see it: the sum of a run is a difference of two prefix sums. Walk the prefix sums, keep the smallest one seen so far, and the best run ending here is the current prefix sum minus that smallest earlier one. That's also O(n).

Checking every start and end is O(n²), which is up to 50 million sums on the largest test.

The tests catch these mistakes:

- Starting the best sum at `0` returns `0` when every value is negative (`all-negative`). A run must hold at least one value.
- Adding up all the positive values ignores the rule that a run's values sit next to each other (`gap-not-worth-crossing`).
- Resetting the running sum to `0` before adding the value, without starting the best at the first value, also fails when every value is negative.
