// Plausible mistake: says an empty staircase has no way up.
export function countWays(steps) {
  if (steps === 0) return 0
  let previous = 1
  let current = 1
  for (let i = 2; i <= steps; i++) [previous, current] = [current, previous + current]
  return current
}
