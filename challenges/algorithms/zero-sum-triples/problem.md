# Zero-sum triples

From `numbers`, find every triple of values at three different positions that adds up to `0`. Two triples count as the same if they hold the same three values, so report each set of values once.

The tests compare your answer exactly, so return the triples in this order:

- Write each triple with its values from smallest to largest, allowing ties, such as `[-5,1,4]`.
- Sort the triples by their first value, then their second, then their third.

If there are none, return `[]`.

- `[4,-5,1,-1,0,3]` returns `[[-5,1,4],[-1,0,1]]`.
- `[2,-1,-1,2,-4]` returns `[[-4,2,2],[-1,-1,2]]`. A value can be used twice when it appears twice, and `[-1,-1,2]` is reported once although either `2` makes it.

The list holds 0 to 1,000 values, each between −100,000 and 100,000. You may reorder `numbers`. Aim for O(n²) time. Trying every three positions is O(n³), up to about 166 million triples, and is likely to run out of time on the largest tests. In JavaScript and TypeScript, if your solution's work grows clearly faster than O(n²), the results add a note. It doesn't change your score.
