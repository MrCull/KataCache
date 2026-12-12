// The natural recursive depth must pass within the recursion budget.
export function treeDepth(root) {
  if (root === null) return 0
  return 1 + Math.max(treeDepth(root.left), treeDepth(root.right))
}
