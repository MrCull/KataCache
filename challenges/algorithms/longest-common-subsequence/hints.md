1. Compare the last characters of the two strings. If they match, what's left to solve? If they don't, which smaller problems could hold the answer?
2. Let `best(i, j)` be the answer for the first `i` characters of `first` and the first `j` characters of `second`. Each value depends only on its neighbours with a smaller `i` or `j`.
3. Fill a table of `best` values row by row. On a match, take the diagonal value plus one; otherwise take the larger of the value above and the value to the left.
