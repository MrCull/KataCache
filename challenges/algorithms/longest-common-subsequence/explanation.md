Let `best[i][j]` be the length of the longest common subsequence of the first `i` characters of `first` and the first `j` characters of `second`. With an empty prefix on either side, the answer is `0`. Otherwise look at the last character of each prefix:

- If they're equal, that character can end the common subsequence, so `best[i][j] = best[i-1][j-1] + 1`.
- If not, at least one of them isn't used, so `best[i][j]` is the larger of `best[i-1][j]` and `best[i][j-1]`.

Fill the table row by row and return `best[n][m]`. That's O(n·m) time, one million steps for two strings of 1,000 letters. The table takes O(n·m) space, but each row needs only the row above, so two rows (O(m) space) are enough.

A recursive version with memoisation follows the same rule, but it can nest up to 2,000 calls deep, which is close to the browser runner's limit. A plain recursion without memoisation repeats work and takes exponential time.

The tests catch these mistakes:

- Finding the longest common *substring*, whose characters must sit next to each other, instead of a subsequence (`gaps-allowed`).
- Matching greedily: walking `first` and taking each character at its next position in `second` can use up `second` too early (`greedy-trap`).
- Forgetting that either string may be empty (`one-empty`, `both-empty`).
