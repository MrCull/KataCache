// Plausible mistake: follows only left children.
export function treeDepth(root) {
  let depth = 0
  for (let node = root; node; node = node.left) depth++
  return depth
}
