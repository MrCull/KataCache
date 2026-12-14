export function canFinishAll(courseCount, prerequisites) {
  const waiting = Array.from({ length: courseCount }, () => [])
  const needs = new Array(courseCount).fill(0)
  for (const [course, before] of prerequisites) {
    waiting[before].push(course)
    needs[course]++
  }
  const ready = []
  for (let c = 0; c < courseCount; c++) if (needs[c] === 0) ready.push(c)
  let taken = 0
  while (ready.length > 0) {
    const done = ready.pop()
    taken++
    for (const next of waiting[done]) {
      needs[next]--
      if (needs[next] === 0) ready.push(next)
    }
  }
  return taken === courseCount
}
