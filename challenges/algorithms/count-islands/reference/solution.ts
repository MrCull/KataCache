export function countIslands(grid: string[]): number {
  const rows = grid.length
  const cols = rows ? grid[0]!.length : 0
  const seen = new Uint8Array(rows * cols)
  const steps: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  let islands = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r]![c] !== '#' || seen[r * cols + c]) continue
      islands++
      const stack = [r * cols + c]
      seen[r * cols + c] = 1
      while (stack.length) {
        const cell = stack.pop()!
        const y = Math.floor(cell / cols)
        const x = cell % cols
        for (const [dy, dx] of steps) {
          const ny = y + dy
          const nx = x + dx
          if (ny < 0 || ny >= rows || nx < 0 || nx >= cols) continue
          const next = ny * cols + nx
          if (grid[ny]![nx] === '#' && !seen[next]) {
            seen[next] = 1
            stack.push(next)
          }
        }
      }
    }
  }
  return islands
}
