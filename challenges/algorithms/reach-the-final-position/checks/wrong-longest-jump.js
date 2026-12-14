// Plausible mistake: always takes the longest jump available.
export function canReachEnd(jumps) {
  let i = 0
  while (i < jumps.length - 1) {
    if (jumps[i] === 0) return false
    i += jumps[i]
  }
  return true
}
