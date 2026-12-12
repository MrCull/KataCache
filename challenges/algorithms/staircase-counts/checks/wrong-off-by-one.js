// Plausible mistake: returns the Fibonacci number for n instead of n + 1.
export function countWays(steps) {
  let previous = 0
  let current = 1
  for (let i = 2; i <= steps; i++) [previous, current] = [current, previous + current]
  return steps === 0 ? 1 : current
}
