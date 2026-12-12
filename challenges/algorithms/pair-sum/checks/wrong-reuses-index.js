// Plausible mistake: stores before checking, so one entry can pair with itself.
export function pairSum(numbers, target) {
  for (let i = 0; i < numbers.length; i++) {
    for (let j = i; j < numbers.length; j++) {
      if (numbers[i] + numbers[j] === target) return [i, j]
    }
  }
  return []
}
