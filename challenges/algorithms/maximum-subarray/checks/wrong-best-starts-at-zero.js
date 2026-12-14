// Plausible mistake: the best sum starts at 0, as if an empty run were allowed.
export function maxSubarraySum(numbers) {
  let current = 0
  let best = 0
  for (const n of numbers) {
    current = Math.max(0, current + n)
    best = Math.max(best, current)
  }
  return best
}
