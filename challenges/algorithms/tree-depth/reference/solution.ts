export function treeDepth(root: TreeNode | null): number {
  let depth = 0
  let level: TreeNode[] = root ? [root] : []
  while (level.length > 0) {
    depth++
    const next: TreeNode[] = []
    for (const node of level) {
      if (node.left) next.push(node.left)
      if (node.right) next.push(node.right)
    }
    level = next
  }
  return depth
}
