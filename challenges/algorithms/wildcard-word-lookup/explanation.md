Store the words in a prefix tree (*trie*): each node has children keyed by letter and a flag that marks the end of a word. `add` walks the word from the root, creating missing children, and sets the flag on the last node, in O(L) time for a word of length L.

`matches` is a depth-first search over the tree, driven by the pattern. At position `i` of the pattern and a node:

- past the end of the pattern, the answer is the node's end-of-word flag, because the pattern must cover a whole word;
- at a letter, continue with that child, or return `false` if it doesn't exist;
- at a dot, try each child in turn and return `true` as soon as one leads to a match.

For a pattern of length L, the search uses O(L) stack space and takes O(L) time without dots. With dots it can visit every node down to depth L, but it visits each at most once. The trie stores one node per distinct prefix, including the empty prefix at the root.

A simpler approach groups the words by length and compares the pattern against each word of the same length, which is O(words × L) per call. Two common mistakes: letting a pattern match the start of a longer word (forgetting the end-of-word check), and letting a dot match no letter at all.
