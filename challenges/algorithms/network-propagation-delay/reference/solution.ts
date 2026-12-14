export function propagationDelay(nodeCount: number, links: number[][], start: number): number {
  const outgoing: [number, number][][] = Array.from({ length: nodeCount }, () => [])
  for (const [from, to, delay] of links) outgoing[from].push([to, delay])
  const arrival: number[] = new Array(nodeCount).fill(Infinity)
  const settled: boolean[] = new Array(nodeCount).fill(false)
  arrival[start] = 0
  for (let round = 0; round < nodeCount; round++) {
    let node = -1
    for (let n = 0; n < nodeCount; n++) {
      if (!settled[n] && (node === -1 || arrival[n] < arrival[node])) node = n
    }
    if (arrival[node] === Infinity) return -1
    settled[node] = true
    for (const [to, delay] of outgoing[node]) {
      arrival[to] = Math.min(arrival[to], arrival[node] + delay)
    }
  }
  return Math.max(...arrival)
}
