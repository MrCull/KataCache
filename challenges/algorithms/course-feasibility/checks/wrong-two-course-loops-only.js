// Plausible mistake: only looks for two courses that wait for each other.
export function canFinishAll(courseCount, prerequisites) {
  const pairs = new Set(prerequisites.map(([a, b]) => `${a},${b}`))
  return !prerequisites.some(([a, b]) => a !== b && pairs.has(`${b},${a}`))
}
