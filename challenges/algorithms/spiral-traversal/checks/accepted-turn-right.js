// Another correct approach: walk step by step and turn right at an edge or a visited cell.
export function spiralOrder(grid) {
  const rows = grid.length
  if (rows === 0) return []
  const cols = grid[0].length
  const seen = grid.map((row) => row.map(() => false))
  const moves = [[0, 1], [1, 0], [0, -1], [-1, 0]]
  const out = []
  let r = 0
  let c = 0
  let d = 0
  for (let step = 0; step < rows * cols; step++) {
    out.push(grid[r][c])
    seen[r][c] = true
    let nr = r + moves[d][0]
    let nc = c + moves[d][1]
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || seen[nr][nc]) {
      d = (d + 1) % 4
      nr = r + moves[d][0]
      nc = c + moves[d][1]
    }
    r = nr
    c = nc
  }
  return out
}
