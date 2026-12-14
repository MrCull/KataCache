// Plausible mistake: starts the best length at 1, so an empty list returns 1.
export function longestConsecutiveRun(numbers) {
  const present = new Set(numbers)
  let best = 1
  for (const start of present) {
    if (present.has(start - 1)) continue
    let length = 1
    while (present.has(start + length)) length++
    best = Math.max(best, length)
  }
  return best
}
