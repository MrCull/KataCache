// Plausible mistake: checks each kind's running count, not the nesting order.
export function isBalanced(text) {
  const depth = { '(': 0, '[': 0, '{': 0 }
  const opener = { ')': '(', ']': '[', '}': '{' }
  for (const c of text) {
    if (c in depth) depth[c]++
    else if (--depth[opener[c]] < 0) return false
  }
  return Object.values(depth).every((d) => d === 0)
}
