// A Map iterates in insertion order: re-inserting a key makes it the most recent.
export class LruCache {
  constructor(capacity) {
    this.capacity = capacity
    this.map = new Map()
  }

  get(key) {
    if (!this.map.has(key)) return -1
    const value = this.map.get(key)
    this.map.delete(key)
    this.map.set(key, value)
    return value
  }

  put(key, value) {
    this.map.delete(key)
    if (this.map.size === this.capacity) this.map.delete(this.map.keys().next().value)
    this.map.set(key, value)
  }
}
