import type { Language } from '@practice/judge'
import type { IndexEntry } from '../content/catalogue.ts'
import type { Attempt, Draft, Progress } from '../storage/db.ts'

/**
 * Where a challenge stands for the learner, in one language:
 * - `draft`: code saved, never run.
 * - `compile`: every run so far stopped at a compile error, so there's no score yet.
 * - `scored`: at least one run reached the tests; `best` is its best score.
 */
export type WorkState = 'draft' | 'compile' | 'scored'

export type WorkItem = {
  entry: IndexEntry
  language: Language
  state: WorkState
  /** Best score of a run that reached the tests, or null before one. */
  best: number | null
  /** How many tests that best run passed, out of how many; null when its attempt isn't kept. */
  bestRun: BestRun | null
  /** The saved code differs from the code of the last run (always true for a draft). */
  changed: boolean
  /** When the learner last edited or ran it (ISO). */
  when: string
}

export type YourWork = {
  inProgress: WorkItem[]
  solved: WorkItem[]
  /** The most recently touched unfinished work: not solved yet, or changed since its solve. */
  resume: WorkItem | null
}

const keyOf = (r: { challengeId: string; revision: number; language: Language }) => `${r.challengeId}/${r.revision}/${r.language}`

/**
 * Best only counts runs that reached the tests (docs/decisions/2026-12-16-resume-state.md).
 * Compile errors are saved as attempts with score 0, so an old progress record can say
 * best 0 with no scored run behind it: that's no score yet.
 */
export function scoredBest(progress: Progress | undefined, attempts: readonly Attempt[]): number | null {
  if (!progress) return null
  return progress.best > 0 || attempts.some((a) => a.outcome === 'scored') ? progress.best : null
}

/** The tests the best run passed, out of the suite. */
export type BestRun = { passed: number; total: number }

/** The counts behind the best score, from the attempt progress names as the best. */
export function bestRunOf(progress: Progress | undefined, attempts: readonly Attempt[]): BestRun | null {
  const run = progress && attempts.find((a) => a.attemptId === progress.bestAttemptId)
  return run && run.total > 0 ? { passed: run.passed, total: run.total } : null
}

/**
 * The learner's work, for picking up where they left off: in progress (saved
 * or run, not yet passed) and solved, each most recently touched first, on the
 * catalogue's current revision. One item per challenge and language.
 * `drafts` should hold only edited code: the untouched starter isn't saved.
 */
export function yourWork(
  entries: readonly IndexEntry[],
  progress: readonly Progress[],
  drafts: readonly Draft[],
  attempts: readonly Attempt[],
): YourWork {
  const byId = new Map(entries.map((e) => [e.id, e]))
  const draftBy = new Map(drafts.map((d) => [keyOf(d), d]))
  const progressBy = new Map(progress.map((p) => [keyOf(p), p]))
  const attemptsBy = new Map<string, Attempt[]>()
  for (const a of attempts) attemptsBy.set(keyOf(a), [...(attemptsBy.get(keyOf(a)) ?? []), a])

  const items: WorkItem[] = []
  for (const key of new Set([...progressBy.keys(), ...draftBy.keys()])) {
    const record = progressBy.get(key) ?? draftBy.get(key)!
    const entry = byId.get(record.challengeId)
    if (!entry || entry.revision !== record.revision) continue
    const draft = draftBy.get(key)
    const runs = (attemptsBy.get(key) ?? []).sort((a, b) => b.submittedUtc.localeCompare(a.submittedUtc))
    const last = runs[0]
    const best = scoredBest(progressBy.get(key), runs)
    const ran = progressBy.has(key) || last !== undefined
    items.push({
      entry,
      language: record.language,
      state: !ran ? 'draft' : best === null ? 'compile' : 'scored',
      best,
      bestRun: best === null ? null : bestRunOf(progressBy.get(key), runs),
      changed: draft !== undefined && draft.source !== last?.source,
      when: [draft?.editedUtc ?? '', last?.submittedUtc ?? ''].sort().at(-1)!,
    })
  }
  const newestFirst = (a: WorkItem, b: WorkItem) => b.when.localeCompare(a.when) || a.entry.title.localeCompare(b.entry.title)
  items.sort(newestFirst)
  const solved = items.filter((i) => i.best === 100)
  const inProgress = items.filter((i) => i.best !== 100)
  return { inProgress, solved, resume: items.find((i) => i.best !== 100 || i.changed) ?? null }
}

/** The short status Progress shows beside an unfinished challenge. */
export function workLabel(item: WorkItem): string {
  if (item.best === 100) return item.changed ? 'Changed since solve' : 'Solved'
  if (item.state === 'draft') return 'In progress'
  if (item.state === 'compile') return "Didn't compile yet"
  return bestLabel(item.best!, item.bestRun)
}

/**
 * A best score is the share of tests the best run passed (floor of 100 × passed / total).
 * On its own a percentage reads like a pass rate across everyone, so the label names what's
 * left to do in tests: "4 of 5 tests failing". Tests a run never reached count as failing.
 * Without the counts (the attempt wasn't kept) it falls back to the percentage.
 */
export function bestLabel(best: number, run?: BestRun | null): string {
  if (best === 100) return '✓ Solved'
  if (!run) return `${best}% of tests passed`
  return `${run.total - run.passed} of ${run.total} test${run.total === 1 ? '' : 's'} failing`
}

export function bestTitle(best: number, run?: BestRun | null): string {
  return run ? `Your best run passed ${run.passed} of ${run.total} tests` : `Your best run passed ${best}% of the tests`
}
