export function editDistance(source: string, target: string): number {
  let previous: number[] = Array.from({ length: target.length + 1 }, (_, j) => j)
  for (let i = 1; i <= source.length; i++) {
    const row: number[] = [i]
    for (let j = 1; j <= target.length; j++) {
      row[j] =
        source[i - 1] === target[j - 1]
          ? previous[j - 1]
          : 1 + Math.min(previous[j - 1], previous[j], row[j - 1])
    }
    previous = row
  }
  return previous[target.length]
}
