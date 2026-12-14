// Only put counts as a use, so a key that is read often can still be evicted.
export class LruCache {
  constructor(capacity) {
    this.capacity = capacity
    this.map = new Map()
  }

  get(key) {
    return this.map.has(key) ? this.map.get(key) : -1
  }

  put(key, value) {
    this.map.delete(key)
    if (this.map.size === this.capacity) this.map.delete(this.map.keys().next().value)
    this.map.set(key, value)
  }
}
