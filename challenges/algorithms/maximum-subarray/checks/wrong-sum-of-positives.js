// Plausible mistake: adds every positive value, ignoring that a run must be unbroken.
export function maxSubarraySum(numbers) {
  let total = 0
  for (const n of numbers) if (n > 0) total += n
  return total > 0 ? total : Math.max(...numbers)
}
