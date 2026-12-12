// Plausible mistake: counts every node instead of the longest path.
export function treeDepth(root) {
  if (root === null) return 0
  return 1 + treeDepth(root.left) + treeDepth(root.right)
}
