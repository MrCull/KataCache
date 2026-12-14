# Longest distinct substring

Return the length of the longest substring of `text` in which no character appears twice. A substring is an unbroken run of characters. An empty string returns `0`.

- `"roadrunner"` returns `6`: `"oadrun"` has no repeats, and every run of 7 characters has one.
- `"zzzz"` returns `1`.

`text` holds 0 to 10,000 printable ASCII characters (codes 32 to 126), so spaces and punctuation count as characters, and `A` and `a` are different. Aim for O(n) time.
