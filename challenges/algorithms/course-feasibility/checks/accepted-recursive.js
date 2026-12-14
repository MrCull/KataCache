// Another correct approach: recursive depth-first search with three states.
export function canFinishAll(courseCount, prerequisites) {
  const waiting = Array.from({ length: courseCount }, () => [])
  for (const [course, before] of prerequisites) waiting[before].push(course)
  const state = new Array(courseCount).fill(0) // 0 unvisited, 1 on the path, 2 done
  const hasCycle = (c) => {
    if (state[c] === 1) return true
    if (state[c] === 2) return false
    state[c] = 1
    for (const next of waiting[c]) if (hasCycle(next)) return true
    state[c] = 2
    return false
  }
  for (let c = 0; c < courseCount; c++) if (hasCycle(c)) return false
  return true
}
