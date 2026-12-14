export function canFinishAll(courseCount: number, prerequisites: number[][]): boolean {
  const waiting: number[][] = Array.from({ length: courseCount }, () => [])
  const needs: number[] = new Array(courseCount).fill(0)
  for (const [course, before] of prerequisites) {
    waiting[before].push(course)
    needs[course]++
  }
  const ready: number[] = []
  for (let c = 0; c < courseCount; c++) if (needs[c] === 0) ready.push(c)
  let taken = 0
  while (ready.length > 0) {
    const done = ready.pop()!
    taken++
    for (const next of waiting[done]) {
      needs[next]--
      if (needs[next] === 0) ready.push(next)
    }
  }
  return taken === courseCount
}
