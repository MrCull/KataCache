export function zeroSumTriples(numbers: number[]): number[][] {
  numbers.sort((a, b) => a - b)
  const triples: number[][] = []
  for (let i = 0; i < numbers.length - 2; i++) {
    if (numbers[i] > 0) break
    if (i > 0 && numbers[i] === numbers[i - 1]) continue
    let low = i + 1
    let high = numbers.length - 1
    while (low < high) {
      const sum = numbers[i] + numbers[low] + numbers[high]
      if (sum < 0) low++
      else if (sum > 0) high--
      else {
        triples.push([numbers[i], numbers[low], numbers[high]])
        const matched = numbers[low]
        while (low < high && numbers[low] === matched) low++
        high--
      }
    }
  }
  return triples
}
