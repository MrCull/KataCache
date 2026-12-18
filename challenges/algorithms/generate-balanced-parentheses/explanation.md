Backtracking builds every balanced string without ever producing an unbalanced one. Keep the string so far and two counts, `open` and `close`. Add `(` if `open < pairs`. Add `)` if `close < open`, so it always closes an earlier `(`. When the string reaches `2 × pairs` characters, record it.

Trying `(` before `)` at every step produces the strings in ascending order, because `(` sorts before `)`, so no sort is needed. The number of results is the Catalan number of `pairs` (4,862 for 9), and each takes O(pairs) to build. The recursion goes at most `2 × pairs` steps deep. Keeping a separate string for each prefix can take O(pairs²) extra space along that path, excluding the results.

Generating all 2^(2 × pairs) strings and keeping the balanced ones also works for these sizes, but most of the work is thrown away.

The tests catch these mistakes:

- Allowing `)` whenever fewer than `pairs` have been used, which produces strings like `")("` (`one-pair`, `two-pairs`).
- Returning `[]` instead of `[""]` for zero pairs (`zero-pairs`).
- Trying `)` before `(`, which gives the right strings in the wrong order (`three-pairs`).
