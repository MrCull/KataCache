// Ignores the time asked for and returns the latest value.
export class TimestampedStore {
  constructor() {
    this.latest = new Map()
  }

  set(key, value) {
    this.latest.set(key, value)
  }

  get(key) {
    return this.latest.get(key) ?? ''
  }
}
