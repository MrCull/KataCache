1. Where does the value at row `r`, column `c` end up after a quarter turn clockwise?
2. It moves to row `c`, column `n − 1 − r`. You can build the answer from that directly.
3. To do it in place: transpose the grid (swap `grid[r][c]` with `grid[c][r]`), then reverse each row.
