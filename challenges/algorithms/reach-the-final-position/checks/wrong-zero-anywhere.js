// Plausible mistake: gives up if any position at all holds 0, including the last.
export function canReachEnd(jumps) {
  return jumps.length === 1 || !jumps.includes(0)
}
