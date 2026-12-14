// Another correct approach: the full (n+1) × (m+1) table.
export function editDistance(source, target) {
  const n = source.length
  const m = target.length
  const steps = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      steps[i][j] =
        source[i - 1] === target[j - 1]
          ? steps[i - 1][j - 1]
          : 1 + Math.min(steps[i - 1][j - 1], steps[i - 1][j], steps[i][j - 1])
    }
  }
  return steps[n][m]
}
