export class EventEmitter {
  #handlers = new Map()

  on(event, handler) {
    if (!this.#handlers.has(event)) this.#handlers.set(event, new Set())
    this.#handlers.get(event).add(handler)
  }

  off(event, handler) {
    this.#handlers.get(event)?.delete(handler)
  }

  emit(event, ...args) {
    const handlers = [...(this.#handlers.get(event) ?? [])]
    for (const handler of handlers) handler(...args)
    return handlers.length
  }
}
