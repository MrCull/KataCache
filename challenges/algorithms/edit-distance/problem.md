# Edit distance

You can change a string one character at a time in three ways: insert a character anywhere, delete a character, or replace a character with a different one. Return the smallest number of these steps that turns `source` into `target`. Equal strings need `0` steps.

- `"winter"` to `"water"` returns `2`: replace `i` with `a`, then delete `n`.
- `"garden"` to `"danger"` returns `4`.

Each string holds 0 to 500 lowercase ASCII letters (`a` to `z`). Aim for O(n × m) time, where `n` and `m` are the two lengths.
