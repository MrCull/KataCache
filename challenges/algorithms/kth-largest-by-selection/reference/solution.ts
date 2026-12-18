export function kthLargest(numbers: number[], k: number): number {
  const target = k - 1
  let low = 0
  let high = numbers.length - 1
  while (low < high) {
    const pivot = numbers[low + Math.floor(Math.random() * (high - low + 1))]
    // Larger values go before left, smaller ones after right.
    let left = low
    let right = high
    let i = low
    while (i <= right) {
      if (numbers[i] > pivot) {
        ;[numbers[left], numbers[i]] = [numbers[i], numbers[left]]
        left++
        i++
      } else if (numbers[i] < pivot) {
        ;[numbers[i], numbers[right]] = [numbers[right], numbers[i]]
        // Check the value swapped in from the right before advancing i.
        right--
      } else {
        i++
      }
    }
    if (target < left) high = left - 1
    else if (target > right) low = right + 1
    else return pivot
  }
  return numbers[low]
}
