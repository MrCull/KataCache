// Plausible mistake: treats zero pairs as "nothing to generate".
export function balancedParentheses(pairs) {
  if (pairs === 0) return []
  const results = []
  const build = (text, open, close) => {
    if (text.length === 2 * pairs) return void results.push(text)
    if (open < pairs) build(text + '(', open + 1, close)
    if (close < open) build(text + ')', open, close + 1)
  }
  build('', 0, 0)
  return results
}
