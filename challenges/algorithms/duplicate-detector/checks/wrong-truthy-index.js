// Plausible mistake: stores first positions and tests them for truthiness.
// Position 0 is falsy, so a repeat of the first value is missed.
export function hasDuplicate(numbers) {
  const firstAt = {}
  for (let i = 0; i < numbers.length; i++) {
    if (firstAt[numbers[i]]) return true
    firstAt[numbers[i]] = i
  }
  return false
}
