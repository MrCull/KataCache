import { describe, expect, it } from 'vitest'
import { activeClock, formatDuration, IDLE_LIMIT_MS } from './activity.ts'

describe('active clock', () => {
  it('counts gaps between actions and leaves out long pauses', () => {
    let t = 0
    const clock = activeClock(() => t)
    t = 30_000
    clock.tick()
    t += IDLE_LIMIT_MS + 1 // away for lunch
    clock.tick()
    t += 10_000
    clock.tick()
    expect(clock.take()).toBe(40_000)
    expect(clock.take()).toBe(0)
  })

  it('restarts from now', () => {
    let t = 0
    const clock = activeClock(() => t)
    t = 60_000
    clock.tick()
    t = 100_000
    clock.restart()
    t = 105_000
    clock.tick()
    expect(clock.take()).toBe(5_000)
  })
})

describe('formatDuration', () => {
  it('reads naturally', () => {
    expect(formatDuration(42_400)).toBe('42 s')
    expect(formatDuration(252_000)).toBe('4 min 12 s')
    expect(formatDuration(240_000)).toBe('4 min')
    expect(formatDuration(3_900_000)).toBe('1 h 5 min')
    expect(formatDuration(7_200_000)).toBe('2 h')
  })
})
