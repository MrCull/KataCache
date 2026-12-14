// Plausible mistake: reads nodes in one queue and cuts levels at 1, 2, 4, 8… nodes,
// which only works when every level is full.
export function levelOrder(root) {
  const order = []
  const queue = root ? [root] : []
  for (let q = 0; q < queue.length; q++) {
    const node = queue[q]
    order.push(node.val)
    if (node.left) queue.push(node.left)
    if (node.right) queue.push(node.right)
  }
  const levels = []
  for (let start = 0, width = 1; start < order.length; start += width, width *= 2) {
    levels.push(order.slice(start, start + width))
  }
  return levels
}
