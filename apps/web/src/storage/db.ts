/**
 * Everything the learner owns lives here, on their device (IndexedDB).
 * Store names and keys are brand-neutral so a rename never loses work.
 *
 * If IndexedDB is unavailable (private mode in some browsers, storage
 * blocked), the app keeps working in memory and says so.
 */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { ref } from 'vue'
import type { Language } from '@practice/judge'
import { planImport, type MergePlan, type Records } from './backup.ts'

export const SCHEMA_VERSION = 4
/** Until schema 3, every C# draft compiled with these usings added out of sight. Now learners write their own. */
const LEGACY_CSHARP_USINGS = 'using System;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Text;\n\n'
const MAX_ATTEMPTS_KEPT = 20

export type DraftKey = [challengeId: string, revision: number, language: Language]

export type Draft = {
  challengeId: string
  revision: number
  language: Language
  source: string
  editedUtc: string
}

export type CaseSummary = { caseId: string; verdict: string }

export type Attempt = {
  attemptId: string
  challengeId: string
  revision: number
  language: Language
  source: string
  packHash: string
  outcome: 'scored' | 'compile-error'
  score: number
  passed: number
  total: number
  cases: CaseSummary[]
  submittedUtc: string
  pinned: boolean
}

export type Progress = {
  challengeId: string
  revision: number
  language: Language
  best: number
  latest: number
  bestAttemptId: string
  firstPassId: string | null
  submittedCount: number
  /** Fastest timed solve (see `Activity`). Absent until one is timed. */
  fastestSolveMs?: number
}

/**
 * Effort on one challenge, revision and language since the learner started it
 * or last pressed Reset. The first pass freezes it, so later runs of the
 * same work can't claim a quicker solve.
 */
export type Activity = {
  challengeId: string
  revision: number
  language: Language
  /** Time spent editing and running, without long pauses (see `activeClock`). */
  activeMs: number
  /** Finished test runs, each graded and saved as an attempt. */
  runs: number
  solvedUtc: string | null
  /** A hint was shown before this solve passed. Never affects the score (docs/decisions/2026-12-14-visual-design.md). */
  hintUsed?: boolean
  /** The reference solution was shown before this solve passed. */
  solutionRevealed?: boolean
}

/** Help the learner can ask for while solving. */
export type Help = 'hint' | 'solution'

/** A local date (YYYY-MM-DD) on which the learner passed every test at least once: the day streak counts these. */
export type PassDay = { day: string }

export type Effort = Pick<Activity, 'activeMs' | 'runs'> & { automatic?: boolean }

/** What the learner sees after a run that passes every test. */
export type Completion = Effort & {
  /** No earlier pass in this language. */
  firstPass: boolean
  /** Faster than every earlier timed solve (always true for the first one). */
  personalBest: boolean
  fastestMs: number
  /** This activity was already solved: the stats are from that solve. */
  repeat: boolean
  hintUsed: boolean
  solutionRevealed: boolean
}

interface PracticeDB extends DBSchema {
  drafts: { key: DraftKey; value: Draft }
  attempts: {
    key: string
    value: Attempt
    indexes: { byChallenge: DraftKey }
  }
  progress: { key: DraftKey; value: Progress; indexes: { byChallengeId: string } }
  settings: { key: string; value: { key: string; value: unknown } }
  activity: { key: DraftKey; value: Activity }
  passDays: { key: string; value: PassDay }
}

/** Pure: an old C# draft with the usings it used to get implicitly, written at its top. */
export function withLegacyUsings(draft: Draft): Draft {
  return { ...draft, source: LEGACY_CSHARP_USINGS + draft.source }
}

let dbPromise: Promise<IDBPDatabase<PracticeDB> | null> | null = null
export let storageAvailable = true

function db(): Promise<IDBPDatabase<PracticeDB> | null> {
  dbPromise ??= openDB<PracticeDB>('practice', SCHEMA_VERSION, {
    async upgrade(database, oldVersion, _newVersion, transaction) {
      if (oldVersion < 1) {
        database.createObjectStore('drafts', { keyPath: ['challengeId', 'revision', 'language'] })
        const attempts = database.createObjectStore('attempts', { keyPath: 'attemptId' })
        attempts.createIndex('byChallenge', ['challengeId', 'revision', 'language'])
        const progress = database.createObjectStore('progress', { keyPath: ['challengeId', 'revision', 'language'] })
        progress.createIndex('byChallengeId', 'challengeId')
        database.createObjectStore('settings', { keyPath: 'key' })
      }
      if (oldVersion < 2) database.createObjectStore('activity', { keyPath: ['challengeId', 'revision', 'language'] })
      if (oldVersion < 4) database.createObjectStore('passDays', { keyPath: 'day' })
      // Version 3: C# drafts get the usings they were relying on, written out once, so they keep compiling.
      if (oldVersion >= 1 && oldVersion < 3) {
        let cursor = await transaction.objectStore('drafts').openCursor()
        while (cursor) {
          if (cursor.value.language === 'csharp') await cursor.update(withLegacyUsings(cursor.value))
          cursor = await cursor.continue()
        }
      }
    },
  }).catch(() => {
    storageAvailable = false
    return null
  })
  return dbPromise
}

// In-memory fallback so the session still works without IndexedDB.
const memory = {
  drafts: new Map<string, Draft>(),
  attempts: new Map<string, Attempt>(),
  progress: new Map<string, Progress>(),
  settings: new Map<string, unknown>(),
  activity: new Map<string, Activity>(),
  passDays: new Set<string>(),
}
const k = (key: DraftKey) => key.join('\u0000')

export async function getDraft(key: DraftKey): Promise<Draft | undefined> {
  const d = await db()
  return d ? d.get('drafts', key) : memory.drafts.get(k(key))
}

export async function saveDraft(draft: Draft): Promise<void> {
  const d = await db()
  if (d) await d.put('drafts', draft)
  else memory.drafts.set(k([draft.challengeId, draft.revision, draft.language]), draft)
}

export async function deleteDraft(key: DraftKey): Promise<void> {
  const d = await db()
  if (d) await d.delete('drafts', key)
  else memory.drafts.delete(k(key))
}

export async function getProgress(key: DraftKey): Promise<Progress | undefined> {
  const d = await db()
  return d ? d.get('progress', key) : memory.progress.get(k(key))
}

export async function allProgress(): Promise<Progress[]> {
  const d = await db()
  return d ? d.getAll('progress') : [...memory.progress.values()]
}

export async function attemptsFor(key: DraftKey): Promise<Attempt[]> {
  const d = await db()
  const list = d
    ? await d.getAllFromIndex('attempts', 'byChallenge', key)
    : [...memory.attempts.values()].filter((a) => k([a.challengeId, a.revision, a.language]) === k(key))
  return list.sort((a, b) => b.submittedUtc.localeCompare(a.submittedUtc))
}

/** Pure: how progress changes after a submission. A later failure never erases a pass. */
export function nextProgress(previous: Progress | undefined, attempt: Attempt): Progress {
  const better = !previous || attempt.score > previous.best
  return {
    challengeId: attempt.challengeId,
    revision: attempt.revision,
    language: attempt.language,
    best: better ? attempt.score : previous.best,
    latest: attempt.score,
    bestAttemptId: better ? attempt.attemptId : previous.bestAttemptId,
    firstPassId: previous?.firstPassId ?? (attempt.score === 100 ? attempt.attemptId : null),
    submittedCount: (previous?.submittedCount ?? 0) + 1,
    ...(previous?.fastestSolveMs !== undefined ? { fastestSolveMs: previous.fastestSolveMs } : {}),
  }
}

/** Pure: adds effort to an activity, unless it is already solved. */
export function addEffort(previous: Activity | undefined, key: DraftKey, effort: Effort): Activity {
  const [challengeId, revision, language] = key
  const base = previous ?? { challengeId, revision, language, activeMs: 0, runs: 0, solvedUtc: null }
  if (base.solvedUtc) return base
  return {
    ...base,
    activeMs: base.activeMs + effort.activeMs,
    runs: base.runs + effort.runs,
  }
}

/** Pure: records help on the current solve. Once it has passed, help is free: studying a solved challenge adds no tag. */
export function withHelp(previous: Activity | undefined, key: DraftKey, help: Help): Activity {
  const [challengeId, revision, language] = key
  const base = previous ?? { challengeId, revision, language, activeMs: 0, runs: 0, solvedUtc: null }
  if (base.solvedUtc) return base
  return help === 'hint' ? { ...base, hintUsed: true } : { ...base, solutionRevealed: true }
}

/** Pure: the learner's local date, as YYYY-MM-DD. */
export function localDay(at: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`
}

/** Pure: a submission's effect on progress and activity, and the completion to show if it passed. */
export function settleSubmission(
  previous: { progress: Progress | undefined; activity: Activity | undefined },
  attempt: Attempt,
  effort: Effort,
): { progress: Progress; activity: Activity; completion: Completion | null } {
  const key: DraftKey = [attempt.challengeId, attempt.revision, attempt.language]
  let progress = nextProgress(previous.progress, attempt)
  let activity = addEffort(previous.activity, key, { ...effort, runs: effort.runs + 1 })
  if (attempt.score !== 100) return { progress, activity, completion: null }

  const stats = {
    activeMs: activity.activeMs,
    runs: activity.runs,
    hintUsed: activity.hintUsed === true,
    solutionRevealed: activity.solutionRevealed === true,
  }
  const firstPass = !previous.progress?.firstPassId
  const earlier = previous.progress?.fastestSolveMs
  if (activity.solvedUtc) {
    return { progress, activity, completion: { ...stats, firstPass, personalBest: false, fastestMs: earlier ?? activity.activeMs, repeat: true } }
  }
  // The introductory example counts for progress and streaks, but isn't a timed solve.
  if (effort.automatic) {
    activity = { ...activity, solvedUtc: attempt.submittedUtc }
    return { progress, activity, completion: { ...stats, firstPass, personalBest: false, fastestMs: earlier ?? 0, repeat: false } }
  }
  const personalBest = earlier === undefined || activity.activeMs < earlier
  const fastestMs = personalBest ? activity.activeMs : earlier
  progress = { ...progress, fastestSolveMs: fastestMs }
  activity = { ...activity, solvedUtc: attempt.submittedUtc }
  return { progress, activity, completion: { ...stats, firstPass, personalBest, fastestMs, repeat: false } }
}

/** Pure: which attempts to drop. Keeps the newest 20, the first pass, the best and pinned ones. */
export function attemptsToPrune(attempts: Attempt[], progress: Progress): string[] {
  const newestFirst = [...attempts].sort((a, b) => b.submittedUtc.localeCompare(a.submittedUtc))
  const protectedIds = new Set([progress.bestAttemptId, progress.firstPassId])
  return newestFirst
    .slice(MAX_ATTEMPTS_KEPT)
    .filter((a) => !a.pinned && !protectedIds.has(a.attemptId))
    .map((a) => a.attemptId)
}

/** Records a submission, its progress and the learner's activity together, atomically. */
export async function recordSubmission(
  attempt: Attempt,
  effort: Effort = { activeMs: 0, runs: 0 },
): Promise<{ progress: Progress; completion: Completion | null }> {
  const key: DraftKey = [attempt.challengeId, attempt.revision, attempt.language]
  const d = await db()
  if (!d) {
    const settled = settleSubmission({ progress: memory.progress.get(k(key)), activity: memory.activity.get(k(key)) }, attempt, effort)
    memory.attempts.set(attempt.attemptId, attempt)
    memory.progress.set(k(key), settled.progress)
    memory.activity.set(k(key), settled.activity)
    if (attempt.score === 100) memory.passDays.add(localDay(new Date(attempt.submittedUtc)))
    return settled
  }
  const tx = d.transaction(['attempts', 'progress', 'activity', 'passDays'], 'readwrite')
  const settled = settleSubmission(
    { progress: await tx.objectStore('progress').get(key), activity: await tx.objectStore('activity').get(key) },
    attempt,
    effort,
  )
  await tx.objectStore('attempts').put(attempt)
  await tx.objectStore('progress').put(settled.progress)
  await tx.objectStore('activity').put(settled.activity)
  if (attempt.score === 100) await tx.objectStore('passDays').put({ day: localDay(new Date(attempt.submittedUtc)) })
  const existing = await tx.objectStore('attempts').index('byChallenge').getAll(key)
  for (const id of attemptsToPrune(existing, settled.progress)) await tx.objectStore('attempts').delete(id)
  await tx.done
  return settled
}

/** Tags the current solve with help the learner used (see `withHelp`). */
export async function recordHelp(key: DraftKey, help: Help): Promise<void> {
  const d = await db()
  if (!d) return void memory.activity.set(k(key), withHelp(memory.activity.get(k(key)), key, help))
  const tx = d.transaction('activity', 'readwrite')
  await tx.store.put(withHelp(await tx.store.get(key), key, help))
  await tx.done
}

export async function allActivity(): Promise<Activity[]> {
  const d = await db()
  return d ? d.getAll('activity') : [...memory.activity.values()]
}

/** The local dates with a pass, for the day streak. */
export async function allPassDays(): Promise<string[]> {
  const d = await db()
  return d ? (await d.getAll('passDays')).map((p) => p.day) : [...memory.passDays]
}

/** Adds editing time or example runs to the learner's activity. */
export async function recordEffort(key: DraftKey, effort: Effort): Promise<void> {
  const d = await db()
  if (!d) return void memory.activity.set(k(key), addEffort(memory.activity.get(k(key)), key, effort))
  const tx = d.transaction('activity', 'readwrite')
  await tx.store.put(addEffort(await tx.store.get(key), key, effort))
  await tx.done
}

/** Reset starts a fresh, timed solve. */
export async function clearActivity(key: DraftKey): Promise<void> {
  const d = await db()
  if (d) await d.delete('activity', key)
  else memory.activity.delete(k(key))
}

export async function getSetting<T>(key: string): Promise<T | undefined> {
  const d = await db()
  if (!d) return memory.settings.get(key) as T | undefined
  return (await d.get('settings', key))?.value as T | undefined
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  const d = await db()
  if (d) await d.put('settings', { key, value })
  else memory.settings.set(key, value)
}

/** Everything the learner owns, for a backup. */
export async function allRecords(): Promise<Records> {
  const d = await db()
  if (!d) {
    return {
      drafts: [...memory.drafts.values()],
      attempts: [...memory.attempts.values()],
      progress: [...memory.progress.values()],
      activity: [...memory.activity.values()],
      settings: [...memory.settings].map(([key, value]) => ({ key, value })),
      passDays: [...memory.passDays].map((day) => ({ day })),
    }
  }
  const tx = d.transaction(['drafts', 'attempts', 'progress', 'activity', 'settings', 'passDays'])
  const [drafts, attempts, progress, activity, settings, passDays] = await Promise.all([
    tx.objectStore('drafts').getAll(),
    tx.objectStore('attempts').getAll(),
    tx.objectStore('progress').getAll(),
    tx.objectStore('activity').getAll(),
    tx.objectStore('settings').getAll(),
    tx.objectStore('passDays').getAll(),
  ])
  await tx.done
  return { drafts, attempts, progress, activity, settings, passDays }
}

/**
 * Deletes everything the learner owns on this device, in one transaction:
 * drafts, attempts, progress, activity, pass days and settings. Afterwards the
 * site treats them as a brand new visitor (see docs/decisions/2026-12-16-reset-progress.md).
 */
export async function clearAllRecords(): Promise<void> {
  const d = await db()
  if (!d) {
    for (const store of Object.values(memory)) store.clear()
    return
  }
  const tx = d.transaction(['drafts', 'attempts', 'progress', 'activity', 'settings', 'passDays'], 'readwrite')
  await Promise.all([
    tx.objectStore('drafts').clear(),
    tx.objectStore('attempts').clear(),
    tx.objectStore('progress').clear(),
    tx.objectStore('activity').clear(),
    tx.objectStore('settings').clear(),
    tx.objectStore('passDays').clear(),
  ])
  await tx.done
}

/**
 * Applies an import plan (see `planImport`) in one transaction, so a failure
 * writes nothing. The plan is re-made inside the transaction, against the
 * records as they are now, in case another tab saved in the meantime.
 */
export async function importRecords(incoming: Records): Promise<MergePlan> {
  const d = await db()
  if (!d) {
    const plan = planImport(await allRecords(), incoming)
    const w = plan.writes
    for (const r of w.drafts) memory.drafts.set(k([r.challengeId, r.revision, r.language]), r)
    for (const r of w.attempts) memory.attempts.set(r.attemptId, r)
    for (const r of w.progress) memory.progress.set(k([r.challengeId, r.revision, r.language]), r)
    for (const r of w.activity) memory.activity.set(k([r.challengeId, r.revision, r.language]), r)
    for (const r of w.settings) memory.settings.set(r.key, r.value)
    for (const r of w.passDays) memory.passDays.add(r.day)
    return plan
  }
  const tx = d.transaction(['drafts', 'attempts', 'progress', 'activity', 'settings', 'passDays'], 'readwrite')
  const [drafts, attempts, progress, activity, settings, passDays] = await Promise.all([
    tx.objectStore('drafts').getAll(),
    tx.objectStore('attempts').getAll(),
    tx.objectStore('progress').getAll(),
    tx.objectStore('activity').getAll(),
    tx.objectStore('settings').getAll(),
    tx.objectStore('passDays').getAll(),
  ])
  const plan = planImport({ drafts, attempts, progress, activity, settings, passDays }, incoming)
  const w = plan.writes
  await Promise.all([
    ...w.drafts.map((r) => tx.objectStore('drafts').put(r)),
    ...w.attempts.map((r) => tx.objectStore('attempts').put(r)),
    ...w.progress.map((r) => tx.objectStore('progress').put(r)),
    ...w.activity.map((r) => tx.objectStore('activity').put(r)),
    ...w.settings.map((r) => tx.objectStore('settings').put(r)),
    ...w.passDays.map((r) => tx.objectStore('passDays').put(r)),
  ])
  await tx.done
  return plan
}

/**
 * Whether the browser has agreed to keep our data. `unknown` until checked;
 * `refused` means it may clear it (Safari does after 7 days without a visit).
 */
export const persistence = ref<'unknown' | 'persisted' | 'refused' | 'unsupported'>('unknown')

/** Checks without asking: some browsers show a prompt when asked. */
export async function checkPersistence(): Promise<void> {
  try {
    if (!navigator.storage?.persisted) return void (persistence.value = 'unsupported')
    if (await navigator.storage.persisted()) persistence.value = 'persisted'
  } catch {
    persistence.value = 'unsupported'
  }
}

/** Ask the browser not to evict our data under storage pressure. */
export async function requestPersistence(): Promise<void> {
  try {
    if (!navigator.storage?.persist) return void (persistence.value = 'unsupported')
    persistence.value = (await navigator.storage.persisted()) || (await navigator.storage.persist()) ? 'persisted' : 'refused'
  } catch {
    persistence.value = 'unsupported'
  }
}
