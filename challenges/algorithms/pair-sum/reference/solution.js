export function pairSum(numbers, target) {
  const next = new Map()
  let pair = []
  for (let i = numbers.length - 1; i >= 0; i--) {
    const j = next.get(target - numbers[i])
    if (j !== undefined) pair = [i, j]
    next.set(numbers[i], i)
  }
  return pair
}
