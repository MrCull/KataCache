export class LruCache {
  /**
   * @param {number} capacity
   */
  constructor(capacity) {
    this.capacity = capacity
    this.entries = new Map()
    // Sentinels: head.next is the least recently used entry, tail.prev the most recent.
    this.head = { key: -1, value: -1, prev: null, next: null }
    this.tail = { key: -1, value: -1, prev: this.head, next: null }
    this.head.next = this.tail
  }

  /**
   * @param {number} key
   * @returns {number}
   */
  get(key) {
    const entry = this.entries.get(key)
    if (!entry) return -1
    this.unlink(entry)
    this.append(entry)
    return entry.value
  }

  /**
   * @param {number} key
   * @param {number} value
   * @returns {void}
   */
  put(key, value) {
    const existing = this.entries.get(key)
    if (existing) {
      existing.value = value
      this.unlink(existing)
      this.append(existing)
      return
    }
    if (this.entries.size === this.capacity) {
      const oldest = this.head.next
      this.unlink(oldest)
      this.entries.delete(oldest.key)
    }
    const entry = { key, value, prev: null, next: null }
    this.entries.set(key, entry)
    this.append(entry)
  }

  unlink(entry) {
    entry.prev.next = entry.next
    entry.next.prev = entry.prev
  }

  append(entry) {
    entry.prev = this.tail.prev
    entry.next = this.tail
    this.tail.prev.next = entry
    this.tail.prev = entry
  }
}
