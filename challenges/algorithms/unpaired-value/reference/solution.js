export function unpairedValue(numbers) {
  let result = 0
  for (const n of numbers) result ^= n
  return result
}
