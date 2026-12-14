export function missingValue(numbers: number[]): number {
  const n = numbers.length
  let missing = n
  for (let i = 0; i < n; i++) missing ^= i ^ numbers[i]
  return missing
}
