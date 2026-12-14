// Plausible mistake: tries ) before (, so the strings come out in descending order.
export function balancedParentheses(pairs) {
  const results = []
  const build = (text, open, close) => {
    if (text.length === 2 * pairs) return void results.push(text)
    if (close < open) build(text + ')', open, close + 1)
    if (open < pairs) build(text + '(', open + 1, close)
  }
  build('', 0, 0)
  return results
}
