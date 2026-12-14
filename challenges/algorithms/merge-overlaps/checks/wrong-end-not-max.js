// Plausible mistake: takes the current range's end instead of the larger end,
// so a range sitting inside the previous one shrinks it.
export function mergeOverlaps(intervals) {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0])
  const merged = []
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1]
    if (last && start <= last[1]) last[1] = end
    else merged.push([start, end])
  }
  return merged
}
