Each node must lie strictly between limits set by its ancestors: below every ancestor whose left subtree it's in, and above every ancestor whose right subtree it's in. Visit the tree with those limits. The root has no limits. Going to the left child, the current value becomes the upper limit; going to the right child, it becomes the lower limit. If any node falls outside its limits, the tree isn't a binary search tree. Each node is checked once, so it's O(n) time, and the extra space is the depth of the tree.

An in-order walk (left subtree, then the node, then the right subtree) visits a binary search tree's values in strictly increasing order, so another way is to walk in order and check each value against the previous one.

Values can be the smallest or largest 32-bit integer, so "no limit" must really mean no limit, such as `null`, a 64-bit number or infinity, not the smallest or largest 32-bit value.

The tests catch these mistakes:

- Checking only each node's own children, which misses a value deeper down that breaks an ancestor's rule (`grandchild-breaks-rule`).
- Allowing equal values (`repeated-value`).
- Using the smallest or largest 32-bit value as "no limit", with strict comparisons, which rejects a tree that holds that value (`holds-int32-min`, `holds-int32-max`).
