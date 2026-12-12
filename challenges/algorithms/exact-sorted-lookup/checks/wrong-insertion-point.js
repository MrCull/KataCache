// Plausible mistake: returns where the target would go instead of -1.
export function findIndex(sorted, target) {
  let low = 0
  let high = sorted.length
  while (low < high) {
    const mid = (low + high) >> 1
    if (sorted[mid] < target) low = mid + 1
    else high = mid
  }
  return low
}
