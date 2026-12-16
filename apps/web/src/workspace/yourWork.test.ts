import { describe, expect, it } from 'vitest'
import { entry } from '../test/harness.ts'
import type { Draft, Progress } from '../storage/db.ts'
import { yourWork } from './yourWork.ts'

const progress = (challengeId: string, language: Progress['language'], best: number, revision = 1): Progress => ({
  challengeId, revision, language, best, latest: best, bestAttemptId: 'a', firstPassId: best === 100 ? 'a' : null, submittedCount: 1,
})
const draft = (challengeId: string, language: Draft['language'], editedUtc: string): Draft => ({ challengeId, revision: 1, language, source: '', editedUtc })

describe('yourWork', () => {
  const entries = [entry('a', 'Alpha'), entry('b', 'Beta'), entry('c', 'Gamma', { revision: 2 })]

  it('splits runs into in progress and solved, newest edit first', () => {
    const work = yourWork(
      entries,
      [progress('a', 'javascript', 40), progress('b', 'javascript', 70), progress('a', 'csharp', 100), progress('b', 'csharp', 100)],
      [draft('a', 'javascript', '2026-12-01T00:00:00Z'), draft('b', 'javascript', '2026-12-02T00:00:00Z')],
    )
    expect(work.inProgress.map((i) => [i.entry.id, i.language, i.best])).toEqual([['b', 'javascript', 70], ['a', 'javascript', 40]])
    expect(work.solved.map((i) => [i.entry.id, i.language])).toEqual([['a', 'csharp'], ['b', 'csharp']])
  })

  it('skips challenges that are gone or have a new revision', () => {
    const work = yourWork(entries, [progress('gone', 'javascript', 100), progress('c', 'javascript', 100)], [])
    expect(work.solved).toEqual([])
  })
})
