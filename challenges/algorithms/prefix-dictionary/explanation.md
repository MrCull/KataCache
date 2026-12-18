Use a prefix tree (a *trie*). Each node holds its children, keyed by letter, and a flag that marks the end of a word. The root stands for the empty prefix.

- `add(word)`: start at the root and, for each letter, follow the child for that letter, creating it if it's missing. Mark the last node as the end of a word.
- `contains(word)`: follow the letters from the root. If a child is missing, return `false`. Otherwise return the last node's end-of-word flag.
- `hasPrefix(prefix)`: follow the letters the same way, and return `true` if every child exists.

Each call takes O(L) time for a word or prefix of length L, however many words are stored, and each letter added creates at most one new node beyond the root.

Children can live in a dictionary or in an array of 26 slots indexed by `letter - 'a'`. The array is faster to index; the dictionary uses less space when most nodes have few children.

The common mistake is leaving out the end-of-word flag: then `contains` can't tell a stored word from the start of a longer one.
