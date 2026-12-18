A quarter turn clockwise sends the value at row `r`, column `c` to row `c`, column `n − 1 − r`. Equivalently, row `r` of the answer is column `r` of the grid read from bottom to top. In Python, reversing the order of the rows and unpacking them into `zip` reads all the columns in that order. Building a new grid this way is O(n²) time and O(n²) space.

In place, it's two simple passes. Transposing swaps each `grid[r][c]` with `grid[c][r]`, which mirrors the grid across its main diagonal. Reversing each row then mirrors it left to right. Together the two mirrors make a quarter turn clockwise, in O(n²) time and O(1) extra space. You can also rotate four cells at a time, ring by ring, from the outside in.

The tests catch these mistakes:

- Transposing without reversing the rows, which is a mirror image, not a rotation (`two-by-two`, `three-by-three`).
- Reversing the order of the rows instead of each row, which turns the grid anticlockwise (`two-by-two`).
- Swapping every pair during a transpose, including each pair twice, which swaps everything back (`three-by-three`).
- Not handling a grid with one value or no values (`one-value`, `empty`).
