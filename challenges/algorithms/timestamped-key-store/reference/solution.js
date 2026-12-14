export class TimestampedStore {
  constructor() {
    this.history = new Map()
  }

  /**
   * @param {string} key
   * @param {string} value
   * @param {number} time
   * @returns {void}
   */
  set(key, value, time) {
    if (!this.history.has(key)) this.history.set(key, [])
    this.history.get(key).push({ time, value }) // times only increase, so each list stays sorted
  }

  /**
   * @param {string} key
   * @param {number} time
   * @returns {string}
   */
  get(key, time) {
    const entries = this.history.get(key) ?? []
    // Find the first entry later than `time`; the one before it is the answer.
    let low = 0
    let high = entries.length
    while (low < high) {
      const mid = (low + high) >> 1
      if (entries[mid].time <= time) low = mid + 1
      else high = mid
    }
    return low === 0 ? '' : entries[low - 1].value
  }
}
