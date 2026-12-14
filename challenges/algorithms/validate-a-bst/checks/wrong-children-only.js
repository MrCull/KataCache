// Plausible mistake: compares each node only with its own children.
export function isSearchTree(root) {
  const check = (node) => {
    if (!node) return true
    if (node.left && node.left.val >= node.val) return false
    if (node.right && node.right.val <= node.val) return false
    return check(node.left) && check(node.right)
  }
  return check(root)
}
