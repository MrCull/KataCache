export function propagationDelay(nodeCount: number, links: number[][], start: number): number {
  const outgoing: [number, number][][] = Array.from({ length: nodeCount }, () => [])
  for (const [from, to, delay] of links) outgoing[from].push([to, delay])

  const arrival: number[] = new Array(nodeCount).fill(Infinity)
  arrival[start] = 0
  const queue: Entry[] = [{ node: start, time: 0 }]
  while (queue.length > 0) {
    const { node, time } = popEarliest(queue)
    if (time > arrival[node]) continue // A faster route has already reached this node.
    for (const [to, delay] of outgoing[node]) {
      const candidate = time + delay
      if (candidate < arrival[to]) {
        arrival[to] = candidate
        push(queue, { node: to, time: candidate })
      }
    }
  }

  const last = Math.max(...arrival)
  return last === Infinity ? -1 : last
}

type Entry = { node: number; time: number }

// A min-heap keeps the earliest arrival at the root.
function push(heap: Entry[], entry: Entry): void {
  let i = heap.length
  heap.push(entry)
  while (i > 0) {
    const parent = Math.floor((i - 1) / 2)
    if (heap[parent].time <= entry.time) break
    heap[i] = heap[parent]
    i = parent
  }
  heap[i] = entry
}

function popEarliest(heap: Entry[]): Entry {
  const first = heap[0]
  const last = heap.pop()!
  if (heap.length === 0) return first

  // Move the earlier child up until the last entry fits.
  let i = 0
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1
    const right = child + 1
    if (right < heap.length && heap[right].time < heap[child].time) child = right
    if (last.time <= heap[child].time) break
    heap[i] = heap[child]
    i = child
  }
  heap[i] = last
  return first
}
