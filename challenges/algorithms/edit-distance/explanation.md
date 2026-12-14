Let `steps[i][j]` be the fewest steps that turn the first `i` characters of `source` into the first `j` characters of `target`. Turning a prefix into an empty string takes one delete per character, so `steps[i][0] = i`, and building a prefix from nothing takes one insert per character, so `steps[0][j] = j`. For the rest, compare `source[i−1]` and `target[j−1]`:

- If they're equal, they line up for free: `steps[i][j] = steps[i−1][j−1]`.
- Otherwise the last step was one of three, so take one plus the smallest of `steps[i−1][j−1]` (replace), `steps[i−1][j]` (delete from `source`) and `steps[i][j−1]` (insert into `source`).

The answer is `steps[n][m]`. That's O(n × m) time, 250,000 cells for two 500-letter strings. Each row needs only the row above, so the space can be O(m). This is the Levenshtein distance.

The tests catch these mistakes:

- Counting the positions where the strings differ, which ignores inserts and deletes that shift the rest of the string (`shifted-by-one`).
- Working out the answer from the longest common subsequence as `n + m − 2 × LCS`. That allows only inserts and deletes, so a replace costs two steps (`one-replace`).
- Starting the first row and column at `0` instead of `i` and `j`, which makes an empty string free to turn into anything (`from-empty`, `to-empty`).
