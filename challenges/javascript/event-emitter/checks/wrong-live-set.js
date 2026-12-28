export class EventEmitter {
  events = new Map()
  on(event, handler) {
    if (!this.events.has(event)) this.events.set(event, new Set())
    this.events.get(event).add(handler)
  }
  off(event, handler) {
    this.events.get(event)?.delete(handler)
  }
  emit(event, ...args) {
    let count = 0
    for (const handler of this.events.get(event) ?? []) {
      handler(...args)
      count++
    }
    return count
  }
}
