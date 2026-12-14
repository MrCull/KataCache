// Plausible mistake: transposes, then reverses the order of the rows, which turns it anticlockwise.
export function rotateClockwise(grid) {
  const n = grid.length
  const transposed = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => grid[c][r]))
  return transposed.reverse()
}
