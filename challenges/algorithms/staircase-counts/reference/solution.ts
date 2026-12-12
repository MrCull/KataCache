export function countWays(steps: number): number {
  let previous = 1
  let current = 1
  for (let i = 2; i <= steps; i++) [previous, current] = [current, previous + current]
  return current
}
