export function isBalanced(text: string): boolean {
  const opener: Record<string, string> = { ')': '(', ']': '[', '}': '{' }
  const stack: string[] = []
  for (const c of text) {
    if (c in opener) {
      if (stack.pop() !== opener[c]) return false
    } else stack.push(c)
  }
  return stack.length === 0
}
