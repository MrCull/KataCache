# Level traversal

`root` is the root of a binary tree, or `null` (`None` in Python) for an empty tree. Each node is a `TreeNode` with a `val`, a `left` child and a `right` child. Return the tree's values level by level: a list with one inner list per level, from the root's level down, and each inner list holding that level's values from left to right. An empty tree returns `[]`.

- The tree written `[7,3,10,null,5,8,12]` returns `[[7],[3,10],[5,8,12]]`.
- The tree written `[4,null,9,6]` returns `[[4],[9],[6]]`: 9 is the right child of 4, and 6 is the left child of 9.

In the examples and test results, a tree is written level by level, left to right, with `null` for a missing child; trailing `null`s are left off. Values are 32-bit signed integers. The tree has 0 to 20,000 nodes and is at most 1,000 levels deep. Don't change the tree. Aim for O(n) time.
