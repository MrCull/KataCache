// Plausible mistake: compares the middle with the first value, which breaks when nothing was rotated.
export function rotatedMinimum(numbers) {
  let low = 0
  let high = numbers.length - 1
  while (low < high) {
    const mid = (low + high) >> 1
    if (numbers[mid] >= numbers[low]) low = mid + 1
    else high = mid
  }
  return numbers[low]
}
