// Plausible mistake: always records the first level, so an empty tree gives [[]].
export function levelOrder(root) {
  const levels = []
  let level = root ? [root] : []
  do {
    levels.push(level.map((node) => node.val))
    const next = []
    for (const node of level) {
      if (node.left) next.push(node.left)
      if (node.right) next.push(node.right)
    }
    level = next
  } while (level.length > 0)
  return levels
}
