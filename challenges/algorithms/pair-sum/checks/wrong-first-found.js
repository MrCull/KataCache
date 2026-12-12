// Plausible mistake: returns the first pair met while scanning left to right,
// which is not the pair with the smallest first index when there is a tie.
export function pairSum(numbers, target) {
  const seen = new Map()
  for (let j = 0; j < numbers.length; j++) {
    const i = seen.get(target - numbers[j])
    if (i !== undefined) return [i, j]
    if (!seen.has(numbers[j])) seen.set(numbers[j], j)
  }
  return []
}
