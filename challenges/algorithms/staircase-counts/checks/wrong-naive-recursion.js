// Plausible mistake: correct recurrence, but recomputes everything; far too slow for 45.
export function countWays(steps) {
  if (steps <= 1) return 1
  return countWays(steps - 1) + countWays(steps - 2)
}
