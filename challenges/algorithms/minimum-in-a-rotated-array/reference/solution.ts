export function rotatedMinimum(numbers: number[]): number {
  let low = 0
  let high = numbers.length - 1
  while (low < high) {
    const mid = (low + high) >> 1
    if (numbers[mid] > numbers[high]) low = mid + 1
    else high = mid
  }
  return numbers[low]
}
