export function kthLargest(numbers: number[], k: number): number {
  let values = numbers
  let rank = k
  for (;;) {
    const pivot = values[values.length >> 1]
    const larger = values.filter((v) => v > pivot)
    const equal = values.length - larger.length - values.filter((v) => v < pivot).length
    if (rank <= larger.length) {
      values = larger
    } else if (rank <= larger.length + equal) {
      return pivot
    } else {
      rank -= larger.length + equal
      values = values.filter((v) => v < pivot)
    }
  }
}
