// One minimum variable can't recover the previous minimum after it's popped.
export class MinimumStack {
  constructor() {
    this.values = []
    this.min = Infinity
  }

  push(value) {
    this.values.push(value)
    this.min = Math.min(this.min, value)
  }

  pop() {
    return this.values.pop()
  }

  peek() {
    return this.values.at(-1)
  }

  minimum() {
    return this.min
  }
}
