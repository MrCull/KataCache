// Plausible mistake: the transpose visits every pair twice, swapping each one back.
export function rotateClockwise(grid) {
  const n = grid.length
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) [grid[r][c], grid[c][r]] = [grid[c][r], grid[r][c]]
  }
  for (const row of grid) row.reverse()
  return grid
}
