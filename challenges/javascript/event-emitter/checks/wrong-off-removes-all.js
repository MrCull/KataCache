export class EventEmitter {
  events = new Map()
  on(event, handler) {
    if (!this.events.has(event)) this.events.set(event, new Set())
    this.events.get(event).add(handler)
  }
  off(event) {
    this.events.delete(event)
  }
  emit(event, ...args) {
    const now = [...(this.events.get(event) ?? [])]
    for (const h of now) h(...args)
    return now.length
  }
}
