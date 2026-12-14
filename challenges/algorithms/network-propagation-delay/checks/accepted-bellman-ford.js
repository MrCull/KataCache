// Another correct approach: Bellman-Ford, relaxing every link until nothing improves.
export function propagationDelay(nodeCount, links, start) {
  const arrival = new Array(nodeCount).fill(Infinity)
  arrival[start] = 0
  for (let round = 1; round < nodeCount; round++) {
    let improved = false
    for (const [from, to, delay] of links) {
      if (arrival[from] + delay < arrival[to]) {
        arrival[to] = arrival[from] + delay
        improved = true
      }
    }
    if (!improved) break
  }
  const last = Math.max(...arrival)
  return last === Infinity ? -1 : last
}
