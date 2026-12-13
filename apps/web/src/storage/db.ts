/**
 * Everything the learner owns lives here, on their device (IndexedDB).
 * Store names and keys are brand-neutral so a rename never loses work.
 *
 * If IndexedDB is unavailable (private mode in some browsers, storage
 * blocked), the app keeps working in memory and says so.
 */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Language } from '@practice/judge'

export const SCHEMA_VERSION = 2
/** Until schema 2, every C# draft compiled with these usings added out of sight. Now learners write their own. */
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
      // Version 2: C# drafts get the usings they were relying on, written out once, so they keep compiling.
      if (oldVersion === 1) {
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
  }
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

/** Records a submission and its progress together, atomically. */
export async function recordSubmission(attempt: Attempt): Promise<Progress> {
  const key: DraftKey = [attempt.challengeId, attempt.revision, attempt.language]
  const d = await db()
  if (!d) {
    const progress = nextProgress(memory.progress.get(k(key)), attempt)
    memory.attempts.set(attempt.attemptId, attempt)
    memory.progress.set(k(key), progress)
    return progress
  }
  const tx = d.transaction(['attempts', 'progress'], 'readwrite')
  const progress = nextProgress(await tx.objectStore('progress').get(key), attempt)
  await tx.objectStore('attempts').put(attempt)
  await tx.objectStore('progress').put(progress)
  const existing = await tx.objectStore('attempts').index('byChallenge').getAll(key)
  for (const id of attemptsToPrune(existing, progress)) await tx.objectStore('attempts').delete(id)
  await tx.done
  return progress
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

/** Ask the browser not to evict our data under storage pressure. */
export async function requestPersistence(): Promise<void> {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist()
  } catch {
    // Best effort only.
  }
}
