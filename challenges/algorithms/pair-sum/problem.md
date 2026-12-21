# Pair sum

Also known as two sum.

Find two different positions in `numbers` whose values add up to `target`. Return the two positions as `[i, j]`, counting from 0, with the smaller position first. If no pair adds up to `target`, return `[]`.

If several pairs work, return the one with the smallest `i`. If there's still a tie, choose the smallest `j`.

- `numbers = [4,8,1,6]`, `target = 10` returns `[0,3]`, because `4 + 6 = 10`.
- `numbers = [5]`, `target = 10` returns `[]`: you can't use the same position twice.

`numbers` holds 0 to 100,000 values. Each value, and `target`, is between −100,000,000 and 100,000,000. Don't change `numbers`. Aim for linear time. The tests use at most 1,000 values, so checking every pair passes too, but it misses the point.
