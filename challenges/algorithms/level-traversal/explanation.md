Breadth-first search reads a tree level by level. Start with a list holding the root. While the list isn't empty, record its values as one level, then build the next list from each node's left child and then its right child, skipping missing children. Each node is visited once, so it's O(n) time, and the widest level sets the extra space.

A depth-first search works too, if it carries the depth: visit a node, append its value to the inner list for its depth (creating that list the first time the depth is reached), then visit the left subtree before the right. Visiting left before right keeps each level in left-to-right order. Recursion goes as deep as the tree, at most 1,000 levels here.

The tests catch these mistakes:

- Queueing the right child before the left reverses every level (`three-levels`).
- Returning `[[]]` instead of `[]` for an empty tree (`empty`).
- Putting every value in one flat list, or splitting levels by counting powers of two, which breaks when nodes are missing (`gaps-in-levels`).
