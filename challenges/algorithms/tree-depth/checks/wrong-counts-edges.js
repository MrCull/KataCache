// Plausible mistake: counts edges on the path instead of nodes.
export function treeDepth(root) {
  if (root === null) return 0
  const edges = (node) => (node === null ? -1 : 1 + Math.max(edges(node.left), edges(node.right)))
  return edges(root)
}
