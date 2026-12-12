export function pairSum(numbers: number[], target: number): number[] {
  const next = new Map<number, number>()
  let pair: number[] = []
  for (let i = numbers.length - 1; i >= 0; i--) {
    const j = next.get(target - numbers[i])
    if (j !== undefined) pair = [i, j]
    next.set(numbers[i], i)
  }
  return pair
}
