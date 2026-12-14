// Plausible mistake: uses the int32 extremes as "no limit", so a tree holding them fails.
export function isSearchTree(root) {
  const check = (node, low, high) => {
    if (!node) return true
    if (node.val <= low || node.val >= high) return false
    return check(node.left, low, node.val) && check(node.right, node.val, high)
  }
  return check(root, -2147483648, 2147483647)
}
