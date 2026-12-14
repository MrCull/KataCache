# Rotate square matrix

`grid` is a square of integers: `n` rows of `n` values each. Return the grid turned a quarter turn clockwise, as a new list of rows. The first column, read from bottom to top, becomes the first row, and the first row, read left to right, becomes the last column, read from top to bottom.

- `[[4,9],[7,2]]` returns `[[7,4],[2,9]]`.
- `[[1,0,5],[8,3,6],[2,7,9]]` returns `[[2,8,1],[7,3,0],[9,6,5]]`.

`n` is between 0 and 100, and an empty grid returns `[]`. Values are 32-bit signed integers. You may change `grid` and return it, or build a new grid. Aim for O(n²) time. As a further challenge, rotate it in place with O(1) extra space; the tests can't tell the difference.
