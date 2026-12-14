# Missing value

`numbers` holds `n` different whole numbers, each between `0` and `n` inclusive, in any order. That range has `n + 1` numbers, so exactly one of them is missing. Return it.

- `[3,0,4,1]` returns `2`: here `n = 4`, so the range is `0` to `4`.
- `[2,0,1]` returns `3`: the missing number can be `n` itself.

The list holds 0 to 10,000 numbers. For an empty list, `n = 0` and the answer is `0`. You may reorder `numbers`. Aim for O(n) time and O(1) extra space. Sorting or a set passes the tests too, so the space part is up to you.
