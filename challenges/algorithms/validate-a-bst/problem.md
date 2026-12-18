# Validate a BST

`root` is the root of a binary tree, or `null` (`None` in Python) for an empty tree. Each node is a `TreeNode` with a `val`, a `left` child and a `right` child. Return `true` if the tree is a binary search tree, and `false` if it isn't.

A binary search tree has, at every node, all values in its left subtree strictly smaller than the node's value, and all values in its right subtree strictly larger. So a repeated value makes it not a binary search tree. An empty tree is one.

- The tree written `[50,30,70,null,40,60]` returns `true`.
- The tree written `[50,30,70,null,80]` returns `false`. Node 80 is the right child of 30, which is fine for 30, but 80 sits in the left subtree of 50 and is larger than 50.

In the examples and test results, a tree is written level by level, left to right, with `null` for a missing child; trailing `null`s are left off. Values are any 32-bit signed integers, including the smallest and largest. The tree has 0 to 20,000 nodes and is at most 1,000 levels deep. Don't change the tree. Aim for O(n) time.
