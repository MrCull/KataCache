import { describe, expect, it } from 'vitest'
import { BACKUP_VERSION, buildBackup, isEmptyPlan, mergeProgress, parseBackup, planImport, type Records } from './backup.ts'
import type { Attempt, Draft, Progress } from './db.ts'

const draft = (source: string, challengeId = 'pair-sum'): Draft => ({ challengeId, revision: 1, language: 'javascript', source, editedUtc: '2026-12-14T10:00:00.000Z' })
const attempt = (attemptId: string, score: number): Attempt => ({
  attemptId,
  challengeId: 'pair-sum',
  revision: 1,
  language: 'javascript',
  source: 'export function pairSum() {}',
  packHash: 'h',
  outcome: 'scored',
  score,
  passed: score / 10,
  total: 10,
  cases: [{ caseId: 'single', verdict: 'passed' }],
  submittedUtc: '2026-12-14T10:01:00.000Z',
  pinned: false,
})
const progress = (best: number, more: Partial<Progress> = {}): Progress => ({
  challengeId: 'pair-sum',
  revision: 1,
  language: 'javascript',
  best,
  latest: best,
  bestAttemptId: 'a',
  firstPassId: best === 100 ? 'a' : null,
  submittedCount: 1,
  ...more,
})
const empty = (): Records => ({ drafts: [], attempts: [], progress: [], activity: [], settings: [], passDays: [] })
const full = (): Records => ({
  drafts: [draft('let x = 1')],
  attempts: [attempt('a', 100)],
  progress: [progress(100, { fastestSolveMs: 60_000 })],
  activity: [{ challengeId: 'pair-sum', revision: 1, language: 'javascript', activeMs: 60_000, runs: 2, submits: 1, solvedUtc: '2026-12-14T10:01:00.000Z' }],
  settings: [{ key: 'preferredLanguage', value: 'javascript' }],
  passDays: [{ day: '2026-12-14' }],
})
const text = (records: Records) => JSON.stringify(buildBackup(records, 'abc1234', new Date('2026-12-14T12:00:00Z')))

describe('progress backup', () => {
  it('round-trips every store', () => {
    const parsed = parseBackup(text(full()))
    expect(parsed).toEqual({ ok: true, backup: expect.objectContaining({ schemaVersion: BACKUP_VERSION, appBuild: 'abc1234', records: full() }) })
  })

  it('refuses files that are not backups, are damaged or come from a newer site', () => {
    expect(parseBackup('not json')).toEqual({ ok: false, error: expect.stringContaining("isn't JSON") })
    expect(parseBackup('{"format":"other"}')).toEqual({ ok: false, error: expect.stringContaining('missing') })
    const newer = JSON.parse(text(full()))
    newer.schemaVersion = BACKUP_VERSION + 1
    expect(parseBackup(JSON.stringify(newer))).toEqual({ ok: false, error: expect.stringContaining('newer version') })
  })

  it('checks every record before anything is used', () => {
    const bad = (change: (r: Records & Record<string, unknown[]>) => void) => {
      const records = JSON.parse(JSON.stringify(full()))
      change(records)
      const result = parseBackup(text(records))
      expect(result.ok).toBe(false)
      return result.ok ? '' : result.error
    }
    expect(bad((r) => ((r.progress[0] as Progress).best = 101))).toContain('progress[0].best')
    expect(bad((r) => ((r.drafts[0] as Draft).language = 'cobol' as never))).toContain('drafts[0].language')
    expect(bad((r) => ((r.drafts[0] as Draft).source = 'x'.repeat(300_000)))).toContain('too long')
    expect(bad((r) => ((r.drafts[0] as Record<string, unknown>).extra = 1))).toContain('unexpected field')
    expect(bad((r) => r.attempts.push(r.attempts[0]!))).toContain('duplicates')
    expect(bad((r) => ((r.settings[0] as { value: unknown }).value = { nested: true }))).toContain('short value')
    expect(bad((r) => ((r.drafts[0] as Draft).challengeId = '../etc'))).toContain('challenge id')
  })

  it('restores everything into an empty browser', () => {
    const plan = planImport(empty(), full())
    expect(plan.writes).toEqual(full())
    expect(plan.summary).toEqual({ newSolves: 1, drafts: 1, attempts: 1, draftsKept: 0 })
  })

  it('changes nothing when the backup is already here', () => {
    expect(isEmptyPlan(planImport(full(), full()))).toBe(true)
  })

  it("never replaces this browser's drafts or attempts", () => {
    const local = { ...empty(), drafts: [draft('mine')], attempts: [attempt('a', 40)] }
    const incoming = { ...empty(), drafts: [draft('theirs'), draft('new one', 'reverse-a-string')], attempts: [attempt('a', 100), attempt('b', 100)] }
    const plan = planImport(local, incoming)
    expect(plan.writes.drafts.map((d) => d.source)).toEqual(['new one'])
    expect(plan.writes.attempts.map((a) => a.attemptId)).toEqual(['b'])
    expect(plan.summary.draftsKept).toBe(1)
  })

  it('keeps the better progress from either side', () => {
    const merged = mergeProgress(progress(60, { bestAttemptId: 'x', submittedCount: 3 }), progress(100, { fastestSolveMs: 90_000, submittedCount: 2 }))
    expect(merged).toMatchObject({ best: 100, latest: 60, bestAttemptId: 'a', firstPassId: 'a', submittedCount: 3, fastestSolveMs: 90_000 })
    expect(mergeProgress(progress(100, { fastestSolveMs: 30_000 }), progress(100, { fastestSolveMs: 90_000 })).fastestSolveMs).toBe(30_000)
    expect(planImport({ ...empty(), progress: [progress(60)] }, { ...empty(), progress: [progress(100)] }).summary.newSolves).toBe(1)
  })
})

describe('tags and pass days in backups', () => {
  it('round-trip help tags and pass days', () => {
    const records = full()
    records.activity[0] = { ...records.activity[0]!, hintUsed: true, solutionRevealed: true }
    const parsed = parseBackup(text(records))
    expect(parsed.ok && parsed.backup.records.activity[0]).toMatchObject({ hintUsed: true, solutionRevealed: true })
    expect(parsed.ok && parsed.backup.records.passDays).toEqual([{ day: '2026-12-14' }])
  })

  it('reads backups made before pass days existed', () => {
    const { passDays: _, ...older } = full()
    const parsed = parseBackup(text(older as Records))
    expect(parsed.ok && parsed.backup.records.passDays).toEqual([])
  })

  it('rejects a pass day that is not a date', () => {
    const records = full()
    records.passDays = [{ day: 'yesterday' }]
    const parsed = parseBackup(text(records))
    expect(parsed.ok).toBe(false)
  })

  it('adds the other device\'s pass days, so the streak counts days from both', () => {
    const local = full()
    const incoming = full()
    incoming.passDays = [{ day: '2026-12-13' }, { day: '2026-12-14' }]
    expect(planImport(local, incoming).writes.passDays).toEqual([{ day: '2026-12-13' }])
  })
})
