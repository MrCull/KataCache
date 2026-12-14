// Plausible mistake: removes repeats before ranking, but repeats count separately.
export function kthLargest(numbers, k) {
  const distinct = [...new Set(numbers)].sort((a, b) => b - a)
  return distinct[Math.min(k, distinct.length) - 1]
}
