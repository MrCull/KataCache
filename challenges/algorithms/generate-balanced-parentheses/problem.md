# Generate balanced parentheses

A string of `(` and `)` is balanced when every `(` is closed by a later `)` and every `)` closes an earlier `(`. Given `pairs`, return every balanced string made of exactly `pairs` opening and `pairs` closing brackets, each once, sorted in ascending character order. `(` sorts before `)`.

- `pairs = 2` returns `["(())","()()"]`.
- `pairs = 0` returns `[""]`: the empty string is the one balanced string with no brackets.

`pairs` is between 0 and 9. There are 4,862 balanced strings for 9 pairs.
