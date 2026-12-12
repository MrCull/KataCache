The depth of a non-empty tree is one more than the deeper of its two subtrees: `depth(node) = 1 + max(depth(node.left), depth(node.right))`, with `depth(null) = 0`. That's a few lines of recursion and visits every node once, so O(n) time. It uses stack space proportional to the depth, which is fine for balanced trees and can get large for a long chain.

An iterative alternative walks the tree level by level: put the root in a queue, and for each level remove every node currently in the queue, add their children, and count one level. When the queue is empty, the count is the depth. Same O(n) time, and the space goes to the widest level instead of the call stack.

Common slips: following only the left children, counting edges instead of nodes (one too few), and counting every node instead of the longest path.
