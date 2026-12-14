// Another correct approach: try every string of 2 × pairs brackets and keep the balanced ones.
export function balancedParentheses(pairs) {
  const results = []
  const length = 2 * pairs
  for (let mask = 0; mask < 1 << length; mask++) {
    let depth = 0
    let text = ''
    for (let i = length - 1; i >= 0 && depth >= 0; i--) {
      const opens = ((mask >> i) & 1) === 0
      depth += opens ? 1 : -1
      text += opens ? '(' : ')'
    }
    if (depth === 0 && text.length === length) results.push(text)
  }
  return results
}
