// Plausible mistake: counts land with no land above or to the left,
// which splits shapes whose arms join lower down.
export function countIslands(grid) {
  let count = 0
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== '#') continue
      const up = r > 0 && grid[r - 1][c] === '#'
      const left = c > 0 && grid[r][c - 1] === '#'
      if (!up && !left) count++
    }
  }
  return count
}
