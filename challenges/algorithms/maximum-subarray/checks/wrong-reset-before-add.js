// Plausible mistake: drops a negative running sum, but starts the best at 0,
// so a list of only negative values returns 0.
export function maxSubarraySum(numbers) {
  let current = 0
  let best = 0
  for (const n of numbers) {
    if (current < 0) current = 0
    current += n
    if (current > best) best = current
  }
  return best
}
