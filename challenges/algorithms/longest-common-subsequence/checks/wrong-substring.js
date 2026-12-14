// Plausible mistake: finds the longest common substring, whose characters must be adjacent.
export function longestCommonSubsequence(first, second) {
  let best = 0
  let previous = new Array(second.length + 1).fill(0)
  for (let i = 1; i <= first.length; i++) {
    const row = new Array(second.length + 1).fill(0)
    for (let j = 1; j <= second.length; j++) {
      if (first[i - 1] === second[j - 1]) {
        row[j] = previous[j - 1] + 1
        best = Math.max(best, row[j])
      }
    }
    previous = row
  }
  return best
}
