# Staircase counts

A staircase has `steps` steps. Each move climbs either one step or two. Return the number of different sequences of moves that reach the top exactly.

- `4` returns `5`: 1+1+1+1, 1+1+2, 1+2+1, 2+1+1 and 2+2.
- `6` returns `13`.

`steps` is from 0 to 45. A staircase with no steps has exactly one way up: make no moves. Every answer fits in a 32-bit signed integer. Aim for linear time.
