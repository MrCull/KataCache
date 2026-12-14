// Another correct approach: depth-first, left before right, appending to each depth's list.
export function levelOrder(root) {
  const levels = []
  const visit = (node, depth) => {
    if (!node) return
    if (levels.length === depth) levels.push([])
    levels[depth].push(node.val)
    visit(node.left, depth + 1)
    visit(node.right, depth + 1)
  }
  visit(root, 0)
  return levels
}
