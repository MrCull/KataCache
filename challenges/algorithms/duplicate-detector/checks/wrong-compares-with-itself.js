// Plausible mistake: the inner loop starts at i, so every value "matches" itself.
export function hasDuplicate(numbers) {
  for (let i = 0; i < numbers.length; i++) {
    for (let j = i; j < numbers.length; j++) {
      if (numbers[i] === numbers[j]) return true
    }
  }
  return false
}
