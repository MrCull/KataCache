export class KthLargestTracker {
  /**
   * @param {number} k
   * @param {number[]} values
   */
  constructor(k, values) {
    this.k = k
    // A min-heap of the k largest numbers so far: heap[0] is the kth largest.
    this.heap = []
    for (const value of values) this.offer(value)
  }

  /**
   * @param {number} value
   * @returns {number}
   */
  add(value) {
    this.offer(value)
    return this.heap[0]
  }

  offer(value) {
    const heap = this.heap
    heap.push(value)
    for (let i = heap.length - 1; i > 0; ) {
      const parent = (i - 1) >> 1
      if (heap[parent] <= heap[i]) break
      ;[heap[parent], heap[i]] = [heap[i], heap[parent]]
      i = parent
    }
    if (heap.length > this.k) this.popSmallest()
  }

  popSmallest() {
    const heap = this.heap
    const last = heap.pop()
    if (heap.length === 0) return
    heap[0] = last
    for (let i = 0; ; ) {
      const left = 2 * i + 1
      const right = left + 1
      let smallest = i
      if (left < heap.length && heap[left] < heap[smallest]) smallest = left
      if (right < heap.length && heap[right] < heap[smallest]) smallest = right
      if (smallest === i) break
      ;[heap[smallest], heap[i]] = [heap[i], heap[smallest]]
      i = smallest
    }
  }
}
