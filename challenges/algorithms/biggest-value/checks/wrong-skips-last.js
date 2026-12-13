// Plausible mistake: an off-by-one loop that never looks at the last entry.
export function biggestValue(numbers) {
  let biggest = numbers[0]
  for (let i = 1; i < numbers.length - 1; i++) if (numbers[i] > biggest) biggest = numbers[i]
  return biggest
}
