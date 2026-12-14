// Keeps the k largest in a sorted array: O(k) per add, but correct.
export class KthLargestTracker {
  constructor(k, values) {
    this.k = k
    this.top = []
    for (const value of values) this.add(value)
  }

  add(value) {
    let i = this.top.length
    while (i > 0 && this.top[i - 1] < value) i--
    this.top.splice(i, 0, value)
    if (this.top.length > this.k) this.top.pop()
    return this.top[this.k - 1]
  }
}
