export class EventEmitter {
  events = new Map()
  on(event, handler) {
    this.events.set(event, [...(this.events.get(event) ?? []), handler])
  }
  off(event, handler) {
    this.events.set(event, (this.events.get(event) ?? []).filter((h) => h !== handler))
  }
  emit(event, ...args) {
    const now = this.events.get(event) ?? []
    for (const h of now) h(...args)
    return now.length
  }
}
