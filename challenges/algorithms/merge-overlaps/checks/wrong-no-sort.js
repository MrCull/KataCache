// Plausible mistake: merges neighbours in the order given, without sorting.
export function mergeOverlaps(intervals) {
  const merged = []
  for (const [start, end] of intervals) {
    const last = merged[merged.length - 1]
    if (last && start <= last[1] && end >= last[0]) {
      last[0] = Math.min(last[0], start)
      last[1] = Math.max(last[1], end)
    } else merged.push([start, end])
  }
  return merged
}
