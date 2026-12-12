1. How does the depth of a tree relate to the depths of its two subtrees?
2. A tree's depth is 1 (for the root) plus the larger of its children's depths, and an empty tree is 0.
3. That recursion is short and correct, and recurses once per level. A level-by-level walk with a queue avoids deep recursion altogether.
