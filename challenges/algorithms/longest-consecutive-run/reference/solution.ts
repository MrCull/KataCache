export function longestConsecutiveRun(numbers: number[]): number {
  const present = new Set(numbers)
  let best = 0
  for (const start of present) {
    if (present.has(start - 1)) continue
    let length = 1
    while (present.has(start + length)) length++
    best = Math.max(best, length)
  }
  return best
}
