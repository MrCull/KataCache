// Another correct approach: sort from largest to smallest and take position k.
export function kthLargest(numbers, k) {
  return [...numbers].sort((a, b) => b - a)[k - 1]
}
