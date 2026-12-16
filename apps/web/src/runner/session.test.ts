// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'
import type { RunEndMessage } from '@practice/contracts'
import type { RunnerConnection } from './connection.ts'
import { startRun } from './session.ts'

afterEach(() => { vi.useRealTimers() })

it.each([
  { efCore: false, ms: 5_000 },
  { efCore: true, ms: 15_000 },
])('times C# execution separately from setup (EF Core $efCore)', async ({ efCore, ms }) => {
  vi.useFakeTimers()
  let finish!: (end: RunEndMessage) => void
  const execute = vi.fn<RunnerConnection['execute']>(() => new Promise<RunEndMessage>((resolve) => { finish = resolve }))
  const cancel = vi.fn()
  const connection = { execute, cancel } as unknown as RunnerConnection
  const handle = startRun(connection, {
    runId: 'one', language: 'csharp', entry: 'Example', source: '',
    csharp: { harness: '', lineOffset: 0, ...(efCore ? { efCore: true } : {}) },
    cases: [{ caseId: 'first', args: [] }], codecs: { params: [], returns: 'json' },
  }, () => {})
  const [request, , stage] = execute.mock.calls[0]!
  expect(request.limits.executionMs).toBe(ms)
  vi.advanceTimersByTime(12_000)
  stage!('testing')
  vi.advanceTimersByTime(ms - 1)
  expect(cancel).not.toHaveBeenCalled()
  stage!('testing')
  vi.advanceTimersByTime(1)
  expect(cancel).toHaveBeenCalledExactlyOnceWith('one')
  finish({ kind: 'cancelled', protocolVersion: 1, runId: 'one' })
  await expect(handle.done).resolves.toMatchObject({ kind: 'runFailed', reason: 'watchdog' })
})
