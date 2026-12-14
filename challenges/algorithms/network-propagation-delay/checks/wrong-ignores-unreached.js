// Plausible mistake: returns the latest arrival among the nodes that were reached.
export function propagationDelay(nodeCount, links, start) {
  const arrival = new Array(nodeCount).fill(Infinity)
  arrival[start] = 0
  for (let round = 1; round < nodeCount; round++) {
    for (const [from, to, delay] of links) arrival[to] = Math.min(arrival[to], arrival[from] + delay)
  }
  return Math.max(...arrival.filter((t) => t !== Infinity))
}
