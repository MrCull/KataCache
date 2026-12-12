// Plausible mistake: never checks that everything opened was closed.
export function isBalanced(text) {
  const opener = { ')': '(', ']': '[', '}': '{' }
  const stack = []
  for (const c of text) {
    if (c in opener) {
      if (stack.pop() !== opener[c]) return false
    } else stack.push(c)
  }
  return true
}
