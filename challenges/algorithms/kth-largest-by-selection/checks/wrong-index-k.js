// Plausible mistake: forgets that positions count from 1 and reads index k.
export function kthLargest(numbers, k) {
  return [...numbers].sort((a, b) => b - a)[k]
}
