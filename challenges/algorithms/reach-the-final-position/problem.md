# Reach the final position

You stand at position `0` of `jumps`. From position `i` you may jump forward by any distance from `1` to `jumps[i]`, so a `0` means you can't move on from there. Return `true` if you can reach the last position, and `false` if you can't. Landing beyond the last position isn't possible, but you never need to: a shorter jump is always allowed.

- `[1,3,0,0,2,1]` returns `true`: jump 1 to position 1, then 3 to position 4, then 1 to the end.
- `[2,1,0,4]` returns `false`: positions 1 and 2 both lead only as far as position 2, which holds `0`.

The list holds 1 to 10,000 values, each between 0 and 10,000. With one value you're already at the last position. Don't change `jumps`. Aim for O(n) time.
