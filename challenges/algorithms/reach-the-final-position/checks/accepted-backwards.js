// Another correct approach: move the goal back whenever a position can reach it.
export function canReachEnd(jumps) {
  let goal = jumps.length - 1
  for (let i = jumps.length - 2; i >= 0; i--) if (i + jumps[i] >= goal) goal = i
  return goal === 0
}
