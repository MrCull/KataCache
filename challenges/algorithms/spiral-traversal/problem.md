# Spiral traversal

`grid` is a rectangle of integers: a list of rows, all the same length. Return every value once, in spiral order. Start at the top-left corner, go right along the top row, down the right column, left along the bottom row and up the left column, then repeat on the rectangle that's left inside, until every value has been read.

- `[[3,8,1],[6,0,4],[9,2,7]]` returns `[3,8,1,4,7,2,9,6,0]`.
- `[[2,7,4,9],[6,1,8,3]]` returns `[2,7,4,9,3,8,1,6]`.

The grid has 0 to 100 rows. If it has any rows, each has 1 to 100 values. An empty grid returns `[]`. Values are 32-bit signed integers, and the grid may be a single row or a single column. Don't change `grid`.
