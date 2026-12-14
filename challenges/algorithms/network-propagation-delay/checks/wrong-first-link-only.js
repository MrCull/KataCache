// Plausible mistake: keeps one delay per pair of nodes, the first one listed.
export function propagationDelay(nodeCount, links, start) {
  const delays = new Map()
  for (const [from, to, delay] of links) {
    const key = `${from},${to}`
    if (!delays.has(key)) delays.set(key, [from, to, delay])
  }
  const arrival = new Array(nodeCount).fill(Infinity)
  arrival[start] = 0
  for (let round = 1; round < nodeCount; round++) {
    for (const [from, to, delay] of delays.values()) arrival[to] = Math.min(arrival[to], arrival[from] + delay)
  }
  const last = Math.max(...arrival)
  return last === Infinity ? -1 : last
}
