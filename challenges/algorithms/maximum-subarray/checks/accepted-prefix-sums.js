// Another correct approach: the best run ending here is this prefix sum minus the smallest earlier one.
export function maxSubarraySum(numbers) {
  let prefix = 0
  let smallestBefore = 0
  let best = -Infinity
  for (const n of numbers) {
    prefix += n
    best = Math.max(best, prefix - smallestBefore)
    smallestBefore = Math.min(smallestBefore, prefix)
  }
  return best
}
