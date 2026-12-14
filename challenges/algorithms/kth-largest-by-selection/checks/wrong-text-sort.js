// Plausible mistake: sort() with no comparator orders numbers as text.
export function kthLargest(numbers, k) {
  return [...numbers].sort().reverse()[k - 1]
}
