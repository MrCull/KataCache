// Plausible mistake: queues the right child before the left, reversing each level.
export function levelOrder(root) {
  const levels = []
  let level = root ? [root] : []
  while (level.length > 0) {
    levels.push(level.map((node) => node.val))
    const next = []
    for (const node of level) {
      if (node.right) next.push(node.right)
      if (node.left) next.push(node.left)
    }
    level = next
  }
  return levels
}
