// Plausible mistake: only counts runs that sit next to each other in the input.
export function longestConsecutiveRun(numbers) {
  let best = numbers.length > 0 ? 1 : 0
  let length = 1
  for (let i = 1; i < numbers.length; i++) {
    length = numbers[i] === numbers[i - 1] + 1 ? length + 1 : 1
    best = Math.max(best, length)
  }
  return best
}
