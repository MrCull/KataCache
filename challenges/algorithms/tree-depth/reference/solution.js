export function treeDepth(root) {
  let depth = 0
  let level = root ? [root] : []
  while (level.length > 0) {
    depth++
    const next = []
    for (const node of level) {
      if (node.left) next.push(node.left)
      if (node.right) next.push(node.right)
    }
    level = next
  }
  return depth
}
