/**
 * Guest-side support for script cases: JavaScript evaluated *inside* QuickJS
 * before the learner's module. Each case is a short test that uses the
 * learner's function or class and returns a value.
 *
 * Time is pretend. `setTimeout`, `setInterval`, `Date` and `performance.now`
 * share a clock that stands still while code runs and jumps to the next timer
 * once there is nothing else to do. So a test that waits 10 seconds takes no
 * time, and every run fires the same timers in the same order on any device.
 */

/** Any moment well after 1970, so `Date.now() - lastRun` works when `lastRun` starts at 0. */
const START = 1_800_000_000_000
/** Stops a timer that is never cleared from using up the whole suite's time. */
const MAX_TIMERS = 10_000
const MAX_DEPTH = 30

/**
 * A function of the built-ins to switch off. Returns
 * - `run(name, value, code)`: starts a test, with the learner's export in scope as `name`, and returns its promise
 * - `tick()`: moves the clock to the next timer and calls it; false when there are none
 * - `encode(value)`: the test's result as plain JSON. What JSON would lose or hide becomes text, such as "‹undefined›"
 */
export const SCRIPT_PRELUDE = `(disabled) => {
  const AsyncFunction = (async () => {}).constructor
  const timers = new Map()
  let now = 0
  let lastId = 0
  let order = 0
  let fired = 0

  const add = (name, callback, ms, args, repeats) => {
    if (typeof callback !== 'function') throw new TypeError(name + ' needs a function to call, but got ' + (callback === null ? 'null' : typeof callback) + '.')
    const delay = Math.max(repeats ? 1 : 0, Math.trunc(Number(ms)) || 0)
    timers.set(++lastId, { at: now + delay, order: ++order, delay, callback, args, repeats })
    return lastId
  }
  const setTimeout = (callback, ms, ...args) => add('setTimeout', callback, ms, args, false)
  const clear = (id) => { timers.delete(id) }
  Object.assign(globalThis, {
    setTimeout,
    setInterval: (callback, ms, ...args) => add('setInterval', callback, ms, args, true),
    clearTimeout: clear,
    clearInterval: clear,
    performance: { now: () => now },
  })
  const clock = () => ${START} + now
  globalThis.Date = new Proxy(Date, {
    construct: (target, args, self) => Reflect.construct(target, args.length ? args : [clock()], self),
    apply: (target) => new target(clock()).toString(),
    get: (target, key) => (key === 'now' ? clock : Reflect.get(target, key)),
  })
  const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms) })

  for (const path of disabled) {
    const names = path.split('.')
    const last = names.pop()
    const owner = names.reduce((o, n) => o[n], globalThis)
    Object.defineProperty(owner, last, {
      configurable: true,
      writable: true,
      value: () => { throw new Error(path + ' is switched off in this challenge: write it yourself.') },
    })
  }

  const encode = (value, depth = 0, above = []) => {
    if (value === undefined) return '‹undefined›'
    if (typeof value === 'number') return Number.isFinite(value) ? value : '‹' + value + '›'
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return value
    if (typeof value !== 'object') return '‹' + typeof value + '›'
    if (above.includes(value)) return '‹circular›'
    if (depth > ${MAX_DEPTH}) return '‹nested too deep›'
    const inner = [...above, value]
    // Array.from visits holes too, so a hole shows as undefined.
    if (Array.isArray(value)) return Array.from(value, (v) => encode(v, depth + 1, inner))
    if (value instanceof Error) return '‹' + value.name + ': ' + value.message + '›'
    const proto = Object.getPrototypeOf(value)
    if (proto !== null && proto !== Object.prototype) return '‹' + (proto.constructor?.name || 'object') + '›'
    return Object.fromEntries(Object.keys(value).map((k) => [k, encode(value[k], depth + 1, inner)]))
  }

  return {
    run: (name, value, code) => new AsyncFunction(name, 'wait', '"use strict";\\n' + code)(value, wait),
    tick: () => {
      let id = 0
      let next = null
      for (const [key, t] of timers) if (!next || t.at < next.at || (t.at === next.at && t.order < next.order)) { id = key; next = t }
      if (!next) return false
      if (++fired > ${MAX_TIMERS}) throw new Error('Stopped after ${MAX_TIMERS.toLocaleString('en-GB')} timers. Is one never cleared?')
      now = next.at
      if (next.repeats) { next.at = now + next.delay; next.order = ++order } else timers.delete(id)
      const { callback, args } = next
      callback(...args)
      return true
    },
    encode: (value) => encode(value),
  }
}`
