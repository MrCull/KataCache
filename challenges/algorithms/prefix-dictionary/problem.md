# Prefix dictionary

Write a class `PrefixDictionary` that stores words and answers two questions about them.

- `new PrefixDictionary()` creates an empty dictionary.
- `add(word)` stores `word`. Adding a word that's already stored changes nothing.
- `contains(word)` returns `true` if `word` itself has been added, and `false` otherwise.
- `hasPrefix(prefix)` returns `true` if at least one added word starts with `prefix`, and `false` otherwise. A word counts as starting with itself.

Each test creates one dictionary and calls its methods in order. The results table shows every call with what it should return (`add` returns nothing).

- After `add("planet")`, `contains("plan")` is `false` but `hasPrefix("plan")` is `true`.
- After `add("cat")` and `add("car")`, `hasPrefix("ca")` is `true` and `hasPrefix("co")` is `false`.

Words and prefixes have 1 to 30 lowercase letters (`a` to `z`). A test makes up to 5,000 calls. Aim for time proportional to the length of the word or prefix on every call, however many words are stored. Checking every stored word passes the tests, but misses the point.
