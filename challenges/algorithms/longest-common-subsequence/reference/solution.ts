export function longestCommonSubsequence(first: string, second: string): number {
  let previous: number[] = new Array(second.length + 1).fill(0)
  for (let i = 1; i <= first.length; i++) {
    const row: number[] = new Array(second.length + 1).fill(0)
    for (let j = 1; j <= second.length; j++) {
      row[j] = first[i - 1] === second[j - 1] ? previous[j - 1] + 1 : Math.max(previous[j], row[j - 1])
    }
    previous = row
  }
  return previous[second.length]
}
