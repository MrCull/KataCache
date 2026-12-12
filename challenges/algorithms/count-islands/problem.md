# Count islands

`grid` is a map given as rows of equal length. `#` is land and `.` is water. Two land cells belong to the same island when they touch horizontally or vertically (diagonal contact doesn't count). Return the number of islands.

- `["##..","#..#","...#"]` returns `2`.
- `["#.#",".#.","#.#"]` returns `5`: no two land cells share an edge.

The grid has 0 to 300 rows and 0 to 300 columns. Leave `grid` unchanged (strings can't be edited in place anyway). Aim for time proportional to the number of cells.
