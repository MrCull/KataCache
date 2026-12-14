// Plausible mistake: after sorting, a repeated value restarts the run.
export function longestConsecutiveRun(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b)
  let best = 0
  let length = 0
  for (let i = 0; i < sorted.length; i++) {
    length = i > 0 && sorted[i] === sorted[i - 1] + 1 ? length + 1 : 1
    best = Math.max(best, length)
  }
  return best
}
