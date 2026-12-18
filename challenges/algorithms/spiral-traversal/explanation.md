Track the unread rectangle with four edges: `top`, `bottom`, `left` and `right`. While it's not empty:

1. Read the top row from `left` to `right`, then move `top` down one.
2. Read the right column from `top` to `bottom`, then move `right` in one.
3. If `top ≤ bottom`, read the bottom row from `right` back to `left`, then move `bottom` up one.
4. If `left ≤ right`, read the left column from `bottom` back up to `top`, then move `left` in one.

Each value is read once, so it's O(rows × columns) time, with O(1) extra space beyond the output.

Another way is to walk step by step, turning right whenever the next cell is off the grid or already read. That needs a grid of visited flags.

The checks in steps 3 and 4 are the usual trap. Without them, a rectangle that's one row or one column thick at the end gets read twice: going right and then back left along the same row (`single-row`, `wide-rectangle`), or down and then back up the same column (`single-column`, `tall-rectangle`).
