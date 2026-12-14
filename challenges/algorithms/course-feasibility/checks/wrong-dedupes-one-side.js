// Plausible mistake: removes repeated arrows but still counts every pair as a prerequisite,
// so a repeated pair leaves its course waiting for ever.
export function canFinishAll(courseCount, prerequisites) {
  const waiting = Array.from({ length: courseCount }, () => new Set())
  const needs = new Array(courseCount).fill(0)
  for (const [course, before] of prerequisites) {
    waiting[before].add(course)
    needs[course]++
  }
  const ready = []
  for (let c = 0; c < courseCount; c++) if (needs[c] === 0) ready.push(c)
  let taken = 0
  while (ready.length > 0) {
    const done = ready.pop()
    taken++
    for (const next of waiting[done]) if (--needs[next] === 0) ready.push(next)
  }
  return taken === courseCount
}
