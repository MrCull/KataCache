// Plausible mistake: sort() with no comparator orders the pairs as text.
export function mergeOverlaps(intervals) {
  const sorted = [...intervals].sort()
  const merged = []
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1]
    if (last && start <= last[1]) last[1] = Math.max(last[1], end)
    else merged.push([start, end])
  }
  return merged
}
