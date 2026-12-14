export function longestDistinctRun(text: string): number {
  const lastSeen = new Map<string, number>()
  let left = 0
  let best = 0
  for (let right = 0; right < text.length; right++) {
    const ch = text[right]
    const seen = lastSeen.get(ch)
    if (seen !== undefined && seen >= left) left = seen + 1
    lastSeen.set(ch, right)
    best = Math.max(best, right - left + 1)
  }
  return best
}
