import { describe, expect, it } from 'vitest'
import { entry } from '../test/harness.ts'
import type { Attempt, Draft, Progress } from '../storage/db.ts'
import { bestLabel, bestTitle, scoredBest, workLabel, yourWork } from './yourWork.ts'

const progress = (challengeId: string, language: Progress['language'], best: number, revision = 1): Progress => ({
  challengeId, revision, language, best, latest: best, bestAttemptId: 'a', firstPassId: best === 100 ? 'a' : null, submittedCount: 1,
})
const draft = (challengeId: string, language: Draft['language'], editedUtc: string, source = 'code'): Draft => ({ challengeId, revision: 1, language, source, editedUtc })
const attempt = (challengeId: string, language: Attempt['language'], submittedUtc: string, over: Partial<Attempt> = {}): Attempt => ({
  attemptId: `${challengeId}-${submittedUtc}`, challengeId, revision: 1, language, source: 'code', packHash: 'h', outcome: 'scored',
  score: 0, passed: 0, total: 10, cases: [], submittedUtc, pinned: false, ...over,
})

describe('yourWork', () => {
  const entries = [entry('a', 'Alpha'), entry('b', 'Beta'), entry('c', 'Gamma', { revision: 2 }), entry('d', 'Delta')]

  it('splits work into in progress and solved, most recently touched first', () => {
    const work = yourWork(
      entries,
      [progress('a', 'javascript', 40), progress('b', 'javascript', 70), progress('a', 'csharp', 100), progress('b', 'csharp', 100)],
      [draft('a', 'javascript', '2026-12-01T00:00:00Z'), draft('b', 'javascript', '2026-12-02T00:00:00Z')],
      [
        attempt('a', 'javascript', '2026-12-01T00:00:00Z', { score: 40 }),
        attempt('b', 'javascript', '2026-12-02T00:00:00Z', { score: 70 }),
        attempt('a', 'csharp', '2026-11-02T00:00:00Z', { score: 100 }),
        attempt('b', 'csharp', '2026-11-01T00:00:00Z', { score: 100 }),
      ],
    )
    expect(work.inProgress.map((i) => [i.entry.id, i.language, i.best])).toEqual([['b', 'javascript', 70], ['a', 'javascript', 40]])
    expect(work.solved.map((i) => [i.entry.id, i.language])).toEqual([['a', 'csharp'], ['b', 'csharp']])
  })

  it('lists edited code that has never run as a draft', () => {
    const work = yourWork(entries, [], [draft('d', 'javascript', '2026-12-03T00:00:00Z')], [])
    expect(work.inProgress).toMatchObject([{ entry: { id: 'd' }, state: 'draft', best: null, changed: true }])
    expect(workLabel(work.inProgress[0]!)).toBe('In progress')
  })

  it("has no score when every run stopped at a compile error, even if an old record says best 0", () => {
    const work = yourWork(entries, [progress('a', 'csharp', 0)], [draft('a', 'csharp', '2026-12-01T00:00:00Z')], [attempt('a', 'csharp', '2026-12-01T00:00:00Z', { outcome: 'compile-error' })])
    expect(work.inProgress[0]).toMatchObject({ state: 'compile', best: null, changed: false })
    expect(workLabel(work.inProgress[0]!)).toBe("Didn't compile yet")
  })

  it('keeps a solve in Solved when its code changes, and offers it to resume', () => {
    const work = yourWork(
      entries,
      [progress('a', 'javascript', 100), progress('b', 'javascript', 100)],
      [draft('a', 'javascript', '2026-12-05T00:00:00Z', 'tinkering'), draft('b', 'javascript', '2026-12-06T00:00:00Z')],
      [attempt('a', 'javascript', '2026-12-01T00:00:00Z', { score: 100 }), attempt('b', 'javascript', '2026-12-06T00:00:00Z', { score: 100 })],
    )
    expect(work.solved.map((i) => [i.entry.id, i.changed])).toEqual([['b', false], ['a', true]])
    expect(workLabel(work.solved[1]!)).toBe('Changed since solve')
    expect(work.resume?.entry.id).toBe('a') // b is newer, but finished
  })

  it('resumes the most recently touched unfinished work', () => {
    const work = yourWork(
      entries,
      [progress('a', 'javascript', 40)],
      [draft('a', 'javascript', '2026-12-01T00:00:00Z'), draft('d', 'typescript', '2026-12-04T00:00:00Z')],
      [attempt('a', 'javascript', '2026-12-02T00:00:00Z', { score: 40 })],
    )
    expect([work.resume?.entry.id, work.resume?.language]).toEqual(['d', 'typescript'])
  })

  it('has nothing to resume when everything is solved and unchanged', () => {
    const work = yourWork(entries, [progress('a', 'javascript', 100)], [draft('a', 'javascript', '2026-12-01T00:00:00Z')], [attempt('a', 'javascript', '2026-12-01T00:00:00Z', { score: 100 })])
    expect(work.resume).toBeNull()
  })

  it("labels a partial best by the tests still failing, counting the best run's attempt", () => {
    const best = { ...progress('a', 'javascript', 20), bestAttemptId: 'a-2026-12-01T00:00:00Z' }
    const work = yourWork(entries, [best], [], [
      attempt('a', 'javascript', '2026-12-02T00:00:00Z', { score: 0, passed: 0, total: 5 }),
      attempt('a', 'javascript', '2026-12-01T00:00:00Z', { score: 20, passed: 1, total: 5 }),
    ])
    expect(work.inProgress[0]!.bestRun).toEqual({ passed: 1, total: 5 })
    expect(workLabel(work.inProgress[0]!)).toBe('4 of 5 tests failing')
  })

  it('skips challenges that are gone or have a new revision', () => {
    const work = yourWork(entries, [progress('gone', 'javascript', 100), progress('c', 'javascript', 100)], [draft('c', 'javascript', '2026-12-01T00:00:00Z')], [])
    expect(work.solved).toEqual([])
    expect(work.inProgress).toEqual([])
  })
})

describe('scoredBest', () => {
  it('counts only runs that reached the tests', () => {
    expect(scoredBest(undefined, [])).toBeNull()
    expect(scoredBest(progress('a', 'javascript', 0), [attempt('a', 'javascript', 't', { outcome: 'compile-error' })])).toBeNull()
    expect(scoredBest(progress('a', 'javascript', 0), [attempt('a', 'javascript', 't')])).toBe(0)
    expect(scoredBest(progress('a', 'javascript', 60), [])).toBe(60)
  })
})

describe('bestLabel', () => {
  it('says how many tests still fail, including ones the run never reached', () => {
    expect(bestLabel(20, { passed: 1, total: 5 })).toBe('4 of 5 tests failing')
    expect(bestLabel(0, { passed: 0, total: 1 })).toBe('1 of 1 test failing')
    expect(bestTitle(20, { passed: 1, total: 5 })).toBe('Your best run passed 1 of 5 tests')
  })

  it('says Solved at 100, and falls back to the percentage without the counts', () => {
    expect(bestLabel(100, { passed: 5, total: 5 })).toBe('✓ Solved')
    expect(bestLabel(40, null)).toBe('40% of tests passed')
    expect(bestTitle(40)).toBe('Your best run passed 40% of the tests')
  })
})
