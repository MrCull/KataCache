// Only counts sets strictly before the time asked for, missing an exact match.
export class TimestampedStore {
  constructor() {
    this.history = new Map()
  }

  set(key, value, time) {
    if (!this.history.has(key)) this.history.set(key, [])
    this.history.get(key).push([time, value])
  }

  get(key, time) {
    const entries = this.history.get(key) ?? []
    for (let i = entries.length - 1; i >= 0; i--) if (entries[i][0] < time) return entries[i][1]
    return ''
  }
}
