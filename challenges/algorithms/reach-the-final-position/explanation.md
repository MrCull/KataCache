Every position up to the furthest one you can reach is reachable too, because a jump can be any length up to its limit. So walk the list once and keep `reach`, the furthest position reached so far, starting at `0`. At position `i`, if `i > reach`, you can't get here, so return `false`. Otherwise set `reach` to the larger of `reach` and `i + jumps[i]`. If you get through the list, or `reach` gets to the last position, return `true`. That's O(n) time and O(1) space.

Working backwards also works: keep a goal, starting at the last position, and move it to `i` whenever `i + jumps[i]` reaches it. You can reach the end if the goal gets back to `0`.

Trying every jump from every position with memoisation is O(n × largest jump), which can be 100 million steps here.

The tests catch these mistakes:

- Always taking the longest jump, which can land on a `0` that a shorter jump avoids (`longest-jump-trap`).
- Returning `false` as soon as any `0` appears, even one you can jump over (`jump-over-zero`) or one at the last position (`zero-at-end`).
- Getting a one-value list wrong: you're already there (`single`).
