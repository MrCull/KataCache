export class EventEmitter {
  events = new Map()
  on(event, handler) {
    const list = this.events.get(event) ?? []
    if (!list.includes(handler)) list.push(handler)
    this.events.set(event, list)
  }
  off(event, handler) {
    const list = this.events.get(event) ?? []
    const at = list.indexOf(handler)
    if (at >= 0) list.splice(at, 1)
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
