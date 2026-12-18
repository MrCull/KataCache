# Minimum rooms

Each entry of `meetings` is a pair `[start, end]` with `start < end`. A meeting uses its room from time `start` up to, but not including, time `end`, so a meeting that ends at `10` and one that starts at `10` can use the same room. Return the fewest rooms that let every meeting take place, with no two meetings in the same room at the same time.

- `[[9,12],[10,11],[11,14],[13,15]]` returns `2`. At most two meetings are running at any moment.
- `[[1,5],[5,8],[8,9]]` returns `1`: each meeting starts as the one before ends.

The list holds 0 to 10,000 meetings in any order, and every time is between 0 and 1,000,000,000. For an empty list, return `0`. You may change `meetings`. Aim for O(n log n) time. In JavaScript and TypeScript, if your solution's work grows clearly faster than that, the results add a note. It doesn't change your score.
