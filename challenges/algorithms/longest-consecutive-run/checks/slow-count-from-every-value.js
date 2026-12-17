// Correct but O(n²) on one long run: counts upwards from every value, not just from where a run starts.
// The scaling note must flag it.
export function longestConsecutiveRun(numbers) {
  const present = new Set(numbers)
  let best = 0
  for (const value of present) {
    let length = 1
    while (present.has(value + length)) length++
    best = Math.max(best, length)
  }
  return best
}
