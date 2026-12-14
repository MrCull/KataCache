export function rotateClockwise(grid) {
  const n = grid.length
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => grid[n - 1 - c][r]))
}
