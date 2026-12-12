// Top-down recursion is fine once results are remembered.
export function countWays(steps, memo = new Map()) {
  if (steps <= 1) return 1
  if (!memo.has(steps)) memo.set(steps, countWays(steps - 1, memo) + countWays(steps - 2, memo))
  return memo.get(steps)
}
