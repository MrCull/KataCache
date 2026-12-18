# Tree depth

`root` is the root of a binary tree, or `null` for an empty tree. Each node is a `TreeNode` with a `val`, a `left` child and a `right` child. Return the tree's depth: the number of nodes on the longest path from the root down to a leaf. An empty tree has depth `0`.

- The tree written `[8,4,12,null,6,10]` has depth `3` (for example 8 → 4 → 6).
- The tree written `[2,1]` has depth `2`.

In the examples and test results, a tree is written level by level, left to right, with `null` for a missing child; trailing `null`s are left off. So `[8,4,12,null,6,10]` means 8 has children 4 and 12, 4 has no left child and a right child 6, and 12 has a left child 10.

The tree has 0 to 20,000 nodes and is at most 1,000 levels deep. Node values are signed 32-bit integers. Leave the tree unchanged and aim for O(n) time.
