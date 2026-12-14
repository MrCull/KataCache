// Plausible mistake: pairs up neighbours without sorting first,
// so copies that aren't next to each other are never matched.
export function unpairedValue(numbers) {
  for (let i = 0; i < numbers.length; i += 2) {
    if (i + 1 === numbers.length || numbers[i] !== numbers[i + 1]) return numbers[i]
  }
  return numbers[numbers.length - 1]
}
