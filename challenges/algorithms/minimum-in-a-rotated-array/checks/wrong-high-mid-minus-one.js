// Plausible mistake: moves high past mid, which can skip the smallest value.
export function rotatedMinimum(numbers) {
  let low = 0
  let high = numbers.length - 1
  while (low < high) {
    const mid = (low + high) >> 1
    if (numbers[mid] > numbers[high]) low = mid + 1
    else high = mid - 1
  }
  return numbers[low]
}
