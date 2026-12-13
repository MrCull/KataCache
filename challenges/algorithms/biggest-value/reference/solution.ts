export function biggestValue(numbers: number[]): number {
  let biggest = numbers[0]
  for (const n of numbers) if (n > biggest) biggest = n
  return biggest
}
