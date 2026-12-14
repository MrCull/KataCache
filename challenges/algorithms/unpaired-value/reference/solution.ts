export function unpairedValue(numbers: number[]): number {
  let result = 0
  for (const n of numbers) result ^= n
  return result
}
