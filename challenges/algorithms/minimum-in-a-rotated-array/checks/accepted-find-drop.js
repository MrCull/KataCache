// Another correct approach: binary search for the first value smaller than the first value.
export function rotatedMinimum(numbers) {
  if (numbers[0] <= numbers[numbers.length - 1]) return numbers[0]
  let low = 1
  let high = numbers.length - 1
  while (low < high) {
    const mid = (low + high) >> 1
    if (numbers[mid] < numbers[0]) high = mid
    else low = mid + 1
  }
  return numbers[low]
}
