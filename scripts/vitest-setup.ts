/**
 * Fails any unit test that writes to console.error or console.warn.
 * Engine crashes (e.g. QuickJS "Aborted(...)") print there and must not pass green.
 * A test that expects such output stubs the console itself.
 */
import { afterEach, beforeEach, expect, vi } from 'vitest'

let calls: string[] = []

beforeEach(() => {
  calls = []
  for (const level of ['error', 'warn'] as const) {
    vi.spyOn(console, level).mockImplementation((...args: unknown[]) => {
      calls.push(`console.${level}: ${args.map(String).join(' ')}`)
    })
  }
})

afterEach(() => {
  vi.restoreAllMocks()
  expect(calls, 'unexpected console.error/warn output').toEqual([])
})
