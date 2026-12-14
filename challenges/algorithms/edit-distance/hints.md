1. Look at the last character of each string. If they match, what's left to do? If they don't, what are the three ways the last step could have gone?
2. Let `steps(i, j)` be the answer for the first `i` characters of `source` and the first `j` characters of `target`. Turning `i` characters into nothing takes `i` deletes.
3. Fill a table row by row. On a match, copy the diagonal value. Otherwise take one plus the smallest of the diagonal (replace), the value above (delete) and the value to the left (insert).
