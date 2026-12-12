# Balanced brackets

`text` contains only the characters `(`, `)`, `[`, `]`, `{` and `}`. Return `true` if it is balanced, and `false` otherwise.

Text is balanced when every opening bracket is closed by a bracket of the same kind, and pairs close in the reverse order they opened, so they nest and never cross. The empty string is balanced.

- `"([]{})"` returns `true`.
- `"([)]"` returns `false`: the `(` is closed while `[` is still open.

`text` holds 0 to 100,000 characters. Aim for linear time.
