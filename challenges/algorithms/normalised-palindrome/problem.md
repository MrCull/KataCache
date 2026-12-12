# Normalised palindrome

Return `true` if `text` reads the same forwards and backwards after normalising it, and `false` otherwise.

To normalise, keep only the ASCII letters `A`–`Z`, `a`–`z` and the digits `0`–`9`, and treat upper- and lower-case letters as equal. Everything else (spaces, punctuation, symbols) is ignored. Text that normalises to nothing counts as a palindrome.

- `"Step on no pets!"` returns `true`: it normalises to `steponnopets`.
- `"Kata cache"` returns `false`: `katacache` reversed is `ehcacatak`.

`text` holds 0 to 200,000 printable ASCII characters. Aim for linear time and constant extra space.
