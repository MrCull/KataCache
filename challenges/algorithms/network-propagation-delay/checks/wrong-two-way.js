// Plausible mistake: treats every link as two-way.
export function propagationDelay(nodeCount, links, start) {
  const arrival = new Array(nodeCount).fill(Infinity)
  arrival[start] = 0
  for (let round = 1; round < nodeCount; round++) {
    for (const [a, b, delay] of links) {
      arrival[b] = Math.min(arrival[b], arrival[a] + delay)
      arrival[a] = Math.min(arrival[a], arrival[b] + delay)
    }
  }
  const last = Math.max(...arrival)
  return last === Infinity ? -1 : last
}
