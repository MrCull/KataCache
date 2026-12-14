type Entry = { key: number; value: number; prev: Entry | null; next: Entry | null }

export class LruCache {
  private readonly capacity: number
  private readonly entries = new Map<number, Entry>()
  // Sentinels: head.next is the least recently used entry, tail.prev the most recent.
  private readonly head: Entry = { key: -1, value: -1, prev: null, next: null }
  private readonly tail: Entry = { key: -1, value: -1, prev: null, next: null }

  constructor(capacity: number) {
    this.capacity = capacity
    this.head.next = this.tail
    this.tail.prev = this.head
  }

  get(key: number): number {
    const entry = this.entries.get(key)
    if (!entry) return -1
    this.unlink(entry)
    this.append(entry)
    return entry.value
  }

  put(key: number, value: number): void {
    const existing = this.entries.get(key)
    if (existing) {
      existing.value = value
      this.unlink(existing)
      this.append(existing)
      return
    }
    if (this.entries.size === this.capacity) {
      const oldest = this.head.next!
      this.unlink(oldest)
      this.entries.delete(oldest.key)
    }
    const entry: Entry = { key, value, prev: null, next: null }
    this.entries.set(key, entry)
    this.append(entry)
  }

  private unlink(entry: Entry): void {
    entry.prev!.next = entry.next
    entry.next!.prev = entry.prev
  }

  private append(entry: Entry): void {
    entry.prev = this.tail.prev
    entry.next = this.tail
    this.tail.prev!.next = entry
    this.tail.prev = entry
  }
}
