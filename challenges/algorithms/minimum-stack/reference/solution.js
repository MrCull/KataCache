export class MinimumStack {
  constructor() {
    // Each entry is a value and the minimum of it and everything below it.
    this.entries = []
  }

  /**
   * @param {number} value
   * @returns {void}
   */
  push(value) {
    const below = this.entries.at(-1)
    this.entries.push({ value, min: below === undefined ? value : Math.min(value, below.min) })
  }

  /**
   * @returns {number}
   */
  pop() {
    return this.entries.pop().value
  }

  /**
   * @returns {number}
   */
  peek() {
    return this.entries.at(-1).value
  }

  /**
   * @returns {number}
   */
  minimum() {
    return this.entries.at(-1).min
  }
}
