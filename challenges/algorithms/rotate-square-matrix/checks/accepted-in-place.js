// Another correct approach: transpose in place, then reverse each row.
export function rotateClockwise(grid) {
  const n = grid.length
  for (let r = 0; r < n; r++) {
    for (let c = r + 1; c < n; c++) [grid[r][c], grid[c][r]] = [grid[c][r], grid[r][c]]
  }
  for (const row of grid) row.reverse()
  return grid
}
