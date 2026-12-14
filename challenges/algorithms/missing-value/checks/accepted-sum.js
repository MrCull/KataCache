// Another correct approach: the range's total minus the list's sum.
export function missingValue(numbers) {
  const n = numbers.length
  let total = (n * (n + 1)) / 2
  for (const v of numbers) total -= v
  return total
}
