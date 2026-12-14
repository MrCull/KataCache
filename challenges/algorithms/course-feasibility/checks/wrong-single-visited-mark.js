// Plausible mistake: one "visited" mark for both "on the current path" and "done",
// so reaching a finished course again looks like a cycle.
export function canFinishAll(courseCount, prerequisites) {
  const waiting = Array.from({ length: courseCount }, () => [])
  for (const [course, before] of prerequisites) waiting[before].push(course)
  const visited = new Array(courseCount).fill(false)
  const hasCycle = (c) => {
    if (visited[c]) return true
    visited[c] = true
    for (const next of waiting[c]) if (hasCycle(next)) return true
    return false
  }
  for (let c = 0; c < courseCount; c++) if (!visited[c] && hasCycle(c)) return false
  return true
}
