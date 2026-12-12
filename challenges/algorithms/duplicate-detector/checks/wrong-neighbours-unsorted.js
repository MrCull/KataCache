// Plausible mistake: compares neighbours without sorting first,
// so repeats that aren't next to each other are missed.
export function hasDuplicate(numbers) {
  for (let i = 1; i < numbers.length; i++) {
    if (numbers[i] === numbers[i - 1]) return true
  }
  return false
}
