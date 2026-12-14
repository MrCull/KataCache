// Sorts numbers as text, which orders 10 before 9 and puts negatives in the wrong place.
export class KthLargestTracker {
  constructor(k, values) {
    this.k = k
    this.values = [...values]
  }

  add(value) {
    this.values.push(value)
    return [...this.values].sort().reverse()[this.k - 1]
  }
}
