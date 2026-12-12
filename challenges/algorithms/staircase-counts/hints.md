1. What was your last move onto the top step?
2. The last move was either one step (from `steps − 1`) or two (from `steps − 2`). So the count for `n` is the count for `n − 1` plus the count for `n − 2`.
3. Plain recursion recomputes the same counts over and over and gets very slow by 40 steps. Build the counts up from 0 instead, keeping just the last two.
