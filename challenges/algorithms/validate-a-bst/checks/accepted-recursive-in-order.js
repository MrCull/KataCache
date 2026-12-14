// Another correct approach: a recursive in-order walk must see strictly increasing values.
export function isSearchTree(root) {
  let previous = null
  const walk = (node) => {
    if (!node) return true
    if (!walk(node.left)) return false
    if (previous !== null && node.val <= previous) return false
    previous = node.val
    return walk(node.right)
  }
  return walk(root)
}
