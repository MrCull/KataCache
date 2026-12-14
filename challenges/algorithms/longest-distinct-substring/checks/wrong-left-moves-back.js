// Plausible mistake: jumps left past the last copy even when that copy is outside the window.
export function longestDistinctRun(text) {
  const lastSeen = new Map()
  let left = 0
  let best = 0
  for (let right = 0; right < text.length; right++) {
    if (lastSeen.has(text[right])) left = lastSeen.get(text[right]) + 1
    lastSeen.set(text[right], right)
    best = Math.max(best, right - left + 1)
  }
  return best
}
