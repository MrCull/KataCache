// Plausible mistake: assumes the list is sorted and finds the first value out of place.
export function missingValue(numbers) {
  for (let i = 0; i < numbers.length; i++) if (numbers[i] !== i) return i
  return numbers.length
}
