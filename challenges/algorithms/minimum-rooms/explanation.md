The fewest rooms equals the largest number of meetings running at once: you need at least that many, and handing a free room to each meeting as it starts never needs more.

Sort the start times and the end times separately. Walk the starts in order with a pointer into the ends. For each start, first move past every end that is at or before it, since those meetings have left their rooms (`end ≤ start` counts as free, because a meeting doesn't use its end time). Then the number of starts seen minus the ends passed is the number of meetings running; keep the largest. Sorting takes O(n log n) time and the walk takes O(n). The two arrays use O(n) extra space.

The Python solution combines the two lists into events. Each start adds one meeting and each end subtracts one. Sorting pairs of `(time, change)` puts `-1` before `+1` at the same time, so a room becomes free before another meeting starts.

A min-heap of end times gives the same answer: sort meetings by start, and for each one, if the earliest-ending meeting in the heap has ended by its start, reuse that room by removing it. Push the new meeting's end. The heap's largest size is the answer.

The tests catch these mistakes:

- Treating a meeting that starts exactly when another ends as overlapping (`back-to-back`).
- Counting how many meetings overlap their neighbour after sorting, rather than how many run at once (`chain-of-overlaps`): in `[1,4],[3,6],[5,8]` each overlaps the next, but only two run at once.
- Returning `1` for no meetings (`no-meetings`).
