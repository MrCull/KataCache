// Plausible mistake: loops while low < high, so a one-entry range is never checked.
export function findIndex(sorted, target) {
  let low = 0
  let high = sorted.length - 1
  while (low < high) {
    const mid = (low + high) >> 1
    if (sorted[mid] === target) return mid
    if (sorted[mid] < target) low = mid + 1
    else high = mid - 1
  }
  return -1
}
