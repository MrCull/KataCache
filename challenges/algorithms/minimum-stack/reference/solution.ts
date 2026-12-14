export class MinimumStack {
  // Each entry is a value and the minimum of it and everything below it.
  private readonly entries: { value: number; min: number }[] = []

  push(value: number): void {
    const below = this.entries.at(-1)
    this.entries.push({ value, min: below === undefined ? value : Math.min(value, below.min) })
  }

  pop(): number {
    return this.entries.pop()!.value
  }

  peek(): number {
    return this.entries.at(-1)!.value
  }

  minimum(): number {
    return this.entries.at(-1)!.min
  }
}
