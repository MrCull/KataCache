// The second stack only takes strictly smaller values, so a repeated minimum is lost on pop.
export class MinimumStack {
  constructor() {
    this.values = []
    this.mins = []
  }

  push(value) {
    this.values.push(value)
    if (this.mins.length === 0 || value < this.mins.at(-1)) this.mins.push(value)
  }

  pop() {
    const value = this.values.pop()
    if (value === this.mins.at(-1)) this.mins.pop()
    return value
  }

  peek() {
    return this.values.at(-1)
  }

  minimum() {
    return this.mins.at(-1)
  }
}
