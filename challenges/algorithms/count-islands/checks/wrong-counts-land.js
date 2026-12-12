// Plausible mistake: counts land cells instead of islands.
export function countIslands(grid) {
  return grid.join('').split('').filter((c) => c === '#').length
}
