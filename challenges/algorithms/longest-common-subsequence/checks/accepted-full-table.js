// Another correct approach: the full (n+1) × (m+1) table.
export function longestCommonSubsequence(first, second) {
  const best = Array.from({ length: first.length + 1 }, () => new Array(second.length + 1).fill(0))
  for (let i = 1; i <= first.length; i++) {
    for (let j = 1; j <= second.length; j++) {
      best[i][j] = first[i - 1] === second[j - 1] ? best[i - 1][j - 1] + 1 : Math.max(best[i - 1][j], best[i][j - 1])
    }
  }
  return best[first.length][second.length]
}
