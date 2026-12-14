// Plausible mistake: on a repeat, starts a fresh window at the repeat,
// forgetting the characters between the earlier copy and the repeat.
export function longestDistinctRun(text) {
  let window = new Set()
  let best = 0
  for (const ch of text) {
    if (window.has(ch)) window = new Set()
    window.add(ch)
    best = Math.max(best, window.size)
  }
  return best
}
