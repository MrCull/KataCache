// Plausible mistake: starts the XOR from the first value and then XORs every
// value, so the first value is counted twice and cancels itself out of the answer.
export function unpairedValue(numbers) {
  let result = numbers[0]
  for (const n of numbers) result ^= n
  return result
}
