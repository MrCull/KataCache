// Correct but O(n³): tries every three positions. The scaling note must flag it.
export function zeroSumTriples(numbers) {
  const found = new Map()
  for (let i = 0; i < numbers.length; i++)
    for (let j = i + 1; j < numbers.length; j++)
      for (let k = j + 1; k < numbers.length; k++)
        if (numbers[i] + numbers[j] + numbers[k] === 0) {
          const triple = [numbers[i], numbers[j], numbers[k]].sort((a, b) => a - b)
          found.set(triple.join(','), triple)
        }
  return [...found.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
}
