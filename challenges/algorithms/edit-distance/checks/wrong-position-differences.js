// Plausible mistake: counts positions that differ, plus the difference in length.
export function editDistance(source, target) {
  let count = Math.abs(source.length - target.length)
  for (let i = 0; i < Math.min(source.length, target.length); i++) if (source[i] !== target[i]) count++
  return count
}
