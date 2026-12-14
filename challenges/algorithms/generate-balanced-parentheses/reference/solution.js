export function balancedParentheses(pairs) {
  const results = []
  const build = (text, open, close) => {
    if (text.length === 2 * pairs) {
      results.push(text)
      return
    }
    if (open < pairs) build(text + '(', open + 1, close)
    if (close < open) build(text + ')', open, close + 1)
  }
  build('', 0, 0)
  return results
}
