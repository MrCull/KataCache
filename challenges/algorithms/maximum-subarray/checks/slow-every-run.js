// Correct but O(n²): sums every run from every start. The scaling note must flag it.
export function maxSubarraySum(numbers) {
  let best = numbers[0]
  for (let start = 0; start < numbers.length; start++) {
    let sum = 0
    for (let end = start; end < numbers.length; end++) {
      sum += numbers[end]
      if (sum > best) best = sum
    }
  }
  return best
}
