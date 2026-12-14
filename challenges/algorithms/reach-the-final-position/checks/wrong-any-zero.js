// Plausible mistake: gives up if any position before the end holds 0.
export function canReachEnd(jumps) {
  return !jumps.slice(0, -1).includes(0)
}
