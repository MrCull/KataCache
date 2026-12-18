# Wildcard word lookup

Write a class `WildcardDictionary` that stores words and checks patterns against them, where a dot can stand for any letter.

- `new WildcardDictionary()` creates an empty dictionary.
- `add(word)` stores `word`. Adding a word that's already stored changes nothing.
- `matches(pattern)` returns `true` if at least one stored word matches `pattern`, and `false` otherwise.

A word matches a pattern when they have the same length and, at every position, the pattern has either the same letter or a dot (`.`). A dot stands for exactly one letter, so the pattern has to cover the whole word.

Each test creates one dictionary and calls its methods in order. The results table shows every call with what it should return (`add` returns nothing).

- After adding `"rust"`, `"rest"` and `"roast"`: `matches("r.st")` is `true`, `matches("r..st")` is `true`, `matches("r.s")` is `false` (no three-letter word), and `matches("....")` is `true`.

Words have 1 to 25 lowercase ASCII letters (`a` to `z`). Patterns have 1 to 25 characters, each a lowercase letter or a dot. A test makes up to 5,000 calls.
