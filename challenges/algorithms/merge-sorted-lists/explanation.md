Walk both lists at once. Start with a placeholder node and a `tail` pointer to it. While both lists have nodes, compare their heads, link the smaller one after `tail`, and advance that list and `tail`. When one list runs out, the other one's remaining nodes are already sorted and all at least as large, so link them after `tail` in one step. The merged list starts at the placeholder's `next`.

Each node is linked once, so it's O(n + m) time, and relinking the given nodes needs O(1) extra space.

A recursive version is shorter: the merged list is the smaller head followed by the merge of everything else. It uses O(n + m) stack space in the worst case, up to 1,000 nested calls here.

The tests catch these mistakes:

- Stopping when the shorter list runs out and losing the rest of the longer one (`second-runs-longer`, `first-runs-longer`).
- Not handling an empty list, either first or second (`first-empty`, `second-empty`, `both-empty`).
- Skipping a value that's already in the result, which drops duplicates (`equal-values`).
