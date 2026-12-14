// Drops repeated numbers, so duplicates don't count separately.
export class KthLargestTracker {
  constructor(k, values) {
    this.k = k
    this.seen = new Set(values)
  }

  add(value) {
    this.seen.add(value)
    return [...this.seen].sort((a, b) => b - a)[this.k - 1]
  }
}
