export class TimestampedStore {
  private readonly history = new Map<string, { time: number; value: string }[]>()

  set(key: string, value: string, time: number): void {
    let entries = this.history.get(key)
    if (!entries) this.history.set(key, (entries = []))
    entries.push({ time, value }) // times only increase, so each list stays sorted
  }

  get(key: string, time: number): string {
    const entries = this.history.get(key) ?? []
    // Find the first entry later than `time`; the one before it is the answer.
    let low = 0
    let high = entries.length
    while (low < high) {
      const mid = (low + high) >> 1
      if (entries[mid]!.time <= time) low = mid + 1
      else high = mid
    }
    return low === 0 ? '' : entries[low - 1]!.value
  }
}
