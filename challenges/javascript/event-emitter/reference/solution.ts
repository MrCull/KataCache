type Handler = (...args: any[]) => void

export class EventEmitter {
  private handlers = new Map<string, Set<Handler>>()

  on(event: string, handler: Handler): void {
    const handlers = this.handlers.get(event) ?? new Set()
    this.handlers.set(event, handlers.add(handler))
  }

  off(event: string, handler: Handler): void {
    this.handlers.get(event)?.delete(handler)
  }

  emit(event: string, ...args: unknown[]): number {
    const handlers = [...(this.handlers.get(event) ?? [])]
    for (const handler of handlers) handler(...args)
    return handlers.length
  }
}
