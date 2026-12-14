Binary search for the rotation point. Keep `low` and `high` around the part that must contain the smallest value, starting with the whole list. Compare the middle value with `numbers[high]`:

- If `numbers[mid] > numbers[high]`, the values drop somewhere after `mid`, so the smallest is in `mid + 1 … high`.
- Otherwise `mid … high` is in increasing order, so the smallest is at `mid` or before it: keep `low … mid`.

When `low == high`, that position holds the smallest value. Each step halves the range, so it's O(log n) time and O(1) space.

Comparing with the last value, not the first, is what makes the unrotated case work without a special check.

The tests catch these mistakes:

- Comparing the middle with the first value instead of the last. With no rotation the first half looks "in order" and the search moves right, past the smallest value (`not-rotated`).
- Setting `high = mid − 1` when the middle might be the smallest value (`ten-thousand-rotated-off-centre`).
- Returning the first value, which only works when the list wasn't rotated.
