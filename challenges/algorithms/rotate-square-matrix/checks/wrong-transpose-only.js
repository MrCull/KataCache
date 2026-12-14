// Plausible mistake: transposes but forgets to reverse the rows.
export function rotateClockwise(grid) {
  const n = grid.length
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => grid[c][r]))
}
