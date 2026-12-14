// Plausible mistake: sorts from smallest to largest, so it finds the kth smallest.
export function kthLargest(numbers, k) {
  return [...numbers].sort((a, b) => a - b)[k - 1]
}
