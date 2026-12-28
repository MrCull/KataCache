export class EventEmitter {
  constructor() {
    this.events = Object.create(null)
  }
  on(event, handler) {
    const now = this.events[event] ?? []
    if (!now.includes(handler)) this.events[event] = [...now, handler]
  }
  off(event, handler) {
    this.events[event] = (this.events[event] ?? []).filter((h) => h !== handler)
  }
  emit(event, ...args) {
    const now = this.events[event] ?? []
    now.forEach((h) => h(...args))
    return now.length
  }
}
