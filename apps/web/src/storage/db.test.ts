import { describe, expect, it } from 'vitest'
import { csharpSolution } from '@practice/judge'
import { addEffort, attemptsToPrune, nextProgress, settleSubmission, withHelp, withLegacyUsings, type Activity, type Attempt, type DraftKey, type Progress } from './db.ts'

const attempt = (id: string, score: number, minute: number, pinned = false): Attempt => ({
  attemptId: id,
  challengeId: 'pair-sum',
  revision: 1,
  language: 'javascript',
  source: '',
  packHash: 'h',
  outcome: 'scored',
  score,
  passed: score / 10,
  total: 10,
  cases: [],
  submittedUtc: `2026-12-12T10:${String(minute).padStart(2, '0')}:00.000Z`,
  pinned,
})

describe('progress', () => {
  it('follows the brief: 80, then 100 (solved), then 60 keeps best 100', () => {
    let p = nextProgress(undefined, attempt('a', 80, 1))
    expect(p).toMatchObject({ best: 80, latest: 80, firstPassId: null, submittedCount: 1 })
    p = nextProgress(p, attempt('b', 100, 2))
    expect(p).toMatchObject({ best: 100, latest: 100, firstPassId: 'b', bestAttemptId: 'b' })
    p = nextProgress(p, attempt('c', 60, 3))
    expect(p).toMatchObject({ best: 100, latest: 60, firstPassId: 'b', bestAttemptId: 'b', submittedCount: 3 })
  })

  it('keeps the first pass even after a later 100', () => {
    let p = nextProgress(undefined, attempt('a', 100, 1))
    p = nextProgress(p, attempt('b', 100, 2))
    expect(p.firstPassId).toBe('a')
    expect(p.bestAttemptId).toBe('a')
  })
})

describe('retention', () => {
  it('keeps the newest 20 plus the first pass, best and pinned attempts', () => {
    const list = [attempt('first-pass', 100, 0), attempt('pinned', 10, 1, true), attempt('old', 10, 2)]
    for (let i = 0; i < 20; i++) list.push(attempt(`new-${i}`, 50, 10 + i))
    const progress = nextProgress(undefined, list[0]!)
    expect(attemptsToPrune(list, progress)).toEqual(['old'])
  })
})

describe('completion stats', () => {
  const key: DraftKey = ['pair-sum', 1, 'javascript']
  const effort = (activeMs: number, runs = 0) => ({ activeMs, runs })
  const submit = (prev: { progress: Progress | undefined; activity: Activity | undefined }, id: string, score: number, ms: number) =>
    settleSubmission(prev, attempt(id, score, 5), effort(ms))

  it('credits a tutorial pass without setting a time to beat', () => {
    const solved = settleSubmission({ progress: undefined, activity: undefined }, attempt('intro', 100, 1), { ...effort(300), automatic: true })
    expect(solved.progress.firstPassId).toBe('intro')
    expect(solved.progress.fastestSolveMs).toBeUndefined()
    expect(solved.completion?.personalBest).toBe(false)
    const timed = submit({ progress: solved.progress, activity: undefined }, 'manual', 100, 5000)
    expect(timed.progress.fastestSolveMs).toBe(5000)
  })

  it('times the first solve from the activity before it', () => {
    let activity = addEffort(undefined, key, effort(60_000))
    const failed = submit({ progress: undefined, activity }, 'a', 80, 30_000)
    expect(failed.completion).toBeNull()
    const solved = submit(failed, 'b', 100, 10_000)
    expect(solved.completion).toEqual({ activeMs: 100_000, runs: 2, firstPass: true, personalBest: true, fastestMs: 100_000, repeat: false, hintUsed: false, solutionRevealed: false })
    expect(solved.progress.fastestSolveMs).toBe(100_000)
    activity = solved.activity
    expect(activity.solvedUtc).not.toBeNull()
  })

  it('freezes a solved activity: running it again shows the same stats and is never a new best', () => {
    const solved = submit({ progress: undefined, activity: undefined }, 'a', 100, 50_000)
    const frozen = addEffort(solved.activity, key, effort(5_000, 1))
    expect(frozen).toEqual(solved.activity)
    const again = submit({ progress: solved.progress, activity: frozen }, 'b', 100, 1_000)
    expect(again.completion).toMatchObject({ activeMs: 50_000, runs: 1, repeat: true, personalBest: false, firstPass: false })
    expect(again.progress.fastestSolveMs).toBe(50_000)
  })

  it('a faster solve after Reset is a personal best; a slower one keeps the old best', () => {
    const first = submit({ progress: undefined, activity: undefined }, 'a', 100, 90_000)
    const faster = submit({ progress: first.progress, activity: undefined }, 'b', 100, 40_000)
    expect(faster.completion).toMatchObject({ personalBest: true, fastestMs: 40_000, firstPass: false })
    const slower = submit({ progress: faster.progress, activity: undefined }, 'c', 100, 70_000)
    expect(slower.completion).toMatchObject({ personalBest: false, fastestMs: 40_000 })
    expect(nextProgress(slower.progress, attempt('d', 20, 9)).fastestSolveMs).toBe(40_000)
  })
})

describe('C# drafts saved before learners wrote their own usings', () => {
  it('get the usings they relied on, written at the top', () => {
    const source = 'public int F(int[] a)\n{\n    return new List<int>(a).Sum();\n}\n'
    const draft = withLegacyUsings({ challengeId: 'pair-sum', revision: 1, language: 'csharp', source, editedUtc: '' })
    expect(draft.source).toBe('using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n\n' + source)
    expect(csharpSolution(draft.source).text).toContain('using System.Text; namespace Learner { public class Solution {')
  })
})

describe('help tags', () => {
  const key: DraftKey = ['pair-sum', 1, 'javascript']
  const pass = (id: string) => attempt(id, 100, 5)
  const fail = (id: string) => attempt(id, 50, 4)
  const effort = { activeMs: 1000, runs: 0 }

  it('tags a solve that used a hint or the solution before it passed, without touching the score', () => {
    const helped = withHelp(withHelp(undefined, key, 'hint'), key, 'solution')
    const { progress, completion } = settleSubmission({ progress: undefined, activity: helped }, pass('a'), effort)
    expect(completion).toMatchObject({ hintUsed: true, solutionRevealed: true, firstPass: true })
    expect(progress.best).toBe(100)
  })

  it('leaves a clean solve untagged', () => {
    const { completion } = settleSubmission({ progress: undefined, activity: undefined }, pass('a'), effort)
    expect(completion).toMatchObject({ hintUsed: false, solutionRevealed: false })
  })

  it('adds no tag for help after the solve passed', () => {
    const solved = settleSubmission({ progress: undefined, activity: undefined }, pass('a'), effort).activity
    const later = withHelp(withHelp(solved, key, 'solution'), key, 'hint')
    expect(later).toEqual(solved)
  })

  it('keeps a tag through failed runs until the pass', () => {
    const helped = withHelp(undefined, key, 'hint')
    const afterFail = settleSubmission({ progress: undefined, activity: helped }, fail('a'), effort)
    const afterPass = settleSubmission(afterFail, pass('b'), effort)
    expect(afterPass.completion?.hintUsed).toBe(true)
  })

  it('clears with Reset: a fresh activity and a clean re-solve carry no tag', () => {
    // Reset deletes the activity (clearActivity), so the next solve starts from nothing.
    const { completion } = settleSubmission({ progress: nextProgress(undefined, pass('a')), activity: undefined }, pass('c'), effort)
    expect(completion).toMatchObject({ hintUsed: false, solutionRevealed: false, repeat: false })
  })
})
