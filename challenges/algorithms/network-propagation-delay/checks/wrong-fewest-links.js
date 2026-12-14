// Plausible mistake: breadth-first search fixes each node's time when it's first reached,
// which follows the fewest links rather than the smallest delay.
export function propagationDelay(nodeCount, links, start) {
  const outgoing = Array.from({ length: nodeCount }, () => [])
  for (const [from, to, delay] of links) outgoing[from].push([to, delay])
  const arrival = new Array(nodeCount).fill(-1)
  arrival[start] = 0
  const queue = [start]
  for (let q = 0; q < queue.length; q++) {
    const node = queue[q]
    for (const [to, delay] of outgoing[node]) {
      if (arrival[to] === -1) {
        arrival[to] = arrival[node] + delay
        queue.push(to)
      }
    }
  }
  return arrival.includes(-1) ? -1 : Math.max(...arrival)
}
