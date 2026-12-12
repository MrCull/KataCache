// Plausible mistake: treats diagonal neighbours as connected.
export function countIslands(grid) {
  const rows = grid.length
  const cols = rows ? grid[0].length : 0
  const seen = new Set()
  let islands = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== '#' || seen.has(r * cols + c)) continue
      islands++
      const stack = [[r, c]]
      seen.add(r * cols + c)
      while (stack.length) {
        const [y, x] = stack.pop()
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const ny = y + dy
            const nx = x + dx
            if (ny < 0 || ny >= rows || nx < 0 || nx >= cols) continue
            if (grid[ny][nx] === '#' && !seen.has(ny * cols + nx)) {
              seen.add(ny * cols + nx)
              stack.push([ny, nx])
            }
          }
        }
      }
    }
  }
  return islands
}
