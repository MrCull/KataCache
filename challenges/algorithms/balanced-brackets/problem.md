# Balanced brackets

`text` contains only the characters `(`, `)`, `[`, `]`, `{` and `}`. Return `true` if it is balanced, and `false` otherwise.

Every closing bracket must match the most recent opening bracket still waiting to be closed. No opening bracket may be left over at the end. The empty string is balanced.

- `"([]{})"` returns `true`.
- `"{(})"` returns `false`: the `{` is closed while `(` is still open.

`text` holds 0 to 10,000 characters. Aim for linear time.
