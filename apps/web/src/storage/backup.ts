/**
 * Progress backups: a versioned JSON file the learner downloads and imports
 * again, on this device or another (docs/decisions/2026-12-14-progress-backups.md).
 *
 * Pure: building, checking and merging. db.ts reads and writes the stores.
 * An imported file is untrusted input. It is checked in full before anything
 * is written, and its code is stored as text, never run.
 */
import { LANGUAGES, type Language } from '@practice/judge'
import type { Activity, Attempt, CaseSummary, Draft, PassDay, Progress } from './db.ts'

export const BACKUP_FORMAT = 'practice-progress'
export const BACKUP_VERSION = 1
/** Bigger than any real backup: 20 attempts of long code for every challenge. */
export const MAX_BACKUP_BYTES = 50 * 1024 * 1024
const MAX_SOURCE = 200_000
const MAX_TEXT = 200
const MAX_RECORDS = 100_000

export type Setting = { key: string; value: unknown }

export type Records = {
  drafts: Draft[]
  attempts: Attempt[]
  progress: Progress[]
  activity: Activity[]
  settings: Setting[]
  passDays: PassDay[]
}

export type Backup = {
  format: typeof BACKUP_FORMAT
  schemaVersion: number
  createdUtc: string
  appBuild: string
  records: Records
}

export function buildBackup(records: Records, appBuild: string, now = new Date()): Backup {
  return { format: BACKUP_FORMAT, schemaVersion: BACKUP_VERSION, createdUtc: now.toISOString(), appBuild, records }
}

// ---- Checking ----

class Invalid extends Error {}

function fail(path: string, problem: string): never {
  throw new Invalid(`${path}: ${problem}`)
}

type Obj = Record<string, unknown>

function obj(v: unknown, path: string, keys: readonly string[], optional: readonly string[] = []): Obj {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) fail(path, 'should be an object')
  const o = v as Obj
  for (const key of Object.keys(o)) if (!keys.includes(key) && !optional.includes(key)) fail(path, `unexpected field "${key}"`)
  for (const key of keys) if (!(key in o)) fail(path, `missing "${key}"`)
  return o
}

function str(v: unknown, path: string, max = MAX_TEXT): string {
  if (typeof v !== 'string') fail(path, 'should be text')
  if (v.length > max) fail(path, 'is too long')
  return v
}

function nullableStr(v: unknown, path: string): string | null {
  return v === null ? null : str(v, path)
}

function int(v: unknown, path: string, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) fail(path, `should be a whole number from ${min} to ${max}`)
  return v
}

function bool(v: unknown, path: string): boolean {
  if (typeof v !== 'boolean') fail(path, 'should be true or false')
  return v
}

function utc(v: unknown, path: string): string {
  const s = str(v, path, 40)
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(s) || Number.isNaN(Date.parse(s))) fail(path, 'should be a UTC time')
  return s
}

function id(v: unknown, path: string): string {
  const s = str(v, path)
  if (!/^[a-z0-9][a-z0-9-]*$/.test(s)) fail(path, 'should be a challenge id')
  return s
}

function language(v: unknown, path: string): Language {
  if (!(LANGUAGES as readonly unknown[]).includes(v)) fail(path, 'should be a known language')
  return v as Language
}

function list<T>(v: unknown, path: string, each: (item: unknown, path: string) => T): T[] {
  if (!Array.isArray(v)) fail(path, 'should be a list')
  if (v.length > MAX_RECORDS) fail(path, 'has too many entries')
  return v.map((item, i) => each(item, `${path}[${i}]`))
}

function keyed(o: Obj, path: string) {
  return { challengeId: id(o.challengeId, `${path}.challengeId`), revision: int(o.revision, `${path}.revision`, 1), language: language(o.language, `${path}.language`) }
}

const draft = (v: unknown, p: string): Draft => {
  const o = obj(v, p, ['challengeId', 'revision', 'language', 'source', 'editedUtc'])
  return { ...keyed(o, p), source: str(o.source, `${p}.source`, MAX_SOURCE), editedUtc: utc(o.editedUtc, `${p}.editedUtc`) }
}

const caseSummary = (v: unknown, p: string): CaseSummary => {
  const o = obj(v, p, ['caseId', 'verdict'])
  return { caseId: str(o.caseId, `${p}.caseId`), verdict: str(o.verdict, `${p}.verdict`) }
}

const attempt = (v: unknown, p: string): Attempt => {
  const o = obj(v, p, ['attemptId', 'challengeId', 'revision', 'language', 'source', 'packHash', 'outcome', 'score', 'passed', 'total', 'cases', 'submittedUtc', 'pinned'])
  if (o.outcome !== 'scored' && o.outcome !== 'compile-error') fail(`${p}.outcome`, 'should be "scored" or "compile-error"')
  return {
    attemptId: str(o.attemptId, `${p}.attemptId`),
    ...keyed(o, p),
    source: str(o.source, `${p}.source`, MAX_SOURCE),
    packHash: str(o.packHash, `${p}.packHash`),
    outcome: o.outcome,
    score: int(o.score, `${p}.score`, 0, 100),
    passed: int(o.passed, `${p}.passed`),
    total: int(o.total, `${p}.total`),
    cases: list(o.cases, `${p}.cases`, caseSummary),
    submittedUtc: utc(o.submittedUtc, `${p}.submittedUtc`),
    pinned: bool(o.pinned, `${p}.pinned`),
  }
}

const progress = (v: unknown, p: string): Progress => {
  const o = obj(v, p, ['challengeId', 'revision', 'language', 'best', 'latest', 'bestAttemptId', 'firstPassId', 'submittedCount'], ['fastestSolveMs'])
  return {
    ...keyed(o, p),
    best: int(o.best, `${p}.best`, 0, 100),
    latest: int(o.latest, `${p}.latest`, 0, 100),
    bestAttemptId: str(o.bestAttemptId, `${p}.bestAttemptId`),
    firstPassId: nullableStr(o.firstPassId, `${p}.firstPassId`),
    submittedCount: int(o.submittedCount, `${p}.submittedCount`),
    ...(o.fastestSolveMs !== undefined ? { fastestSolveMs: int(o.fastestSolveMs, `${p}.fastestSolveMs`) } : {}),
  }
}

const activity = (v: unknown, p: string): Activity => {
  const o = obj(v, p, ['challengeId', 'revision', 'language', 'activeMs', 'runs', 'submits', 'solvedUtc'], ['hintUsed', 'solutionRevealed'])
  return {
    ...keyed(o, p),
    activeMs: int(o.activeMs, `${p}.activeMs`),
    runs: int(o.runs, `${p}.runs`),
    submits: int(o.submits, `${p}.submits`),
    solvedUtc: o.solvedUtc === null ? null : utc(o.solvedUtc, `${p}.solvedUtc`),
    ...(o.hintUsed !== undefined ? { hintUsed: bool(o.hintUsed, `${p}.hintUsed`) } : {}),
    ...(o.solutionRevealed !== undefined ? { solutionRevealed: bool(o.solutionRevealed, `${p}.solutionRevealed`) } : {}),
  }
}

const passDay = (v: unknown, p: string): PassDay => {
  const o = obj(v, p, ['day'])
  if (typeof o.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.day)) fail(`${p}.day`, 'should be a date like 2026-12-14')
  return { day: o.day }
}

/** Settings are small JSON values: a language or a style name. */
const setting = (v: unknown, p: string): Setting => {
  const o = obj(v, p, ['key', 'value'])
  const value = o.value
  if (!['string', 'number', 'boolean'].includes(typeof value) || (typeof value === 'string' && value.length > MAX_TEXT)) fail(`${p}.value`, 'should be a short value')
  return { key: str(o.key, `${p}.key`), value }
}

const recordKey = (r: { challengeId: string; revision: number; language: string }) => `${r.challengeId}\u0000${r.revision}\u0000${r.language}`

function unique<T>(items: T[], key: (t: T) => string, path: string) {
  const seen = new Set<string>()
  for (const [i, item] of items.entries()) {
    const k = key(item)
    if (seen.has(k)) fail(`${path}[${i}]`, 'duplicates an earlier entry')
    seen.add(k)
  }
}

export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: string }

/** Checks a file in full. Nothing in it is trusted until this returns ok. */
export function parseBackup(text: string): ParseResult {
  if (text.length > MAX_BACKUP_BYTES) return { ok: false, error: 'This file is too big to be a progress backup.' }
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, error: "This file isn't a progress backup (it isn't JSON)." }
  }
  try {
    const top = obj(json, 'file', ['format', 'schemaVersion', 'createdUtc', 'appBuild', 'records'])
    if (top.format !== BACKUP_FORMAT) return { ok: false, error: "This file isn't a progress backup from this site." }
    const version = int(top.schemaVersion, 'schemaVersion', 1)
    if (version > BACKUP_VERSION) return { ok: false, error: 'This backup comes from a newer version of the site. Reload the page and try again.' }
    // passDays came later: older backups don't have them.
    const r = obj(top.records, 'records', ['drafts', 'attempts', 'progress', 'activity', 'settings'], ['passDays'])
    const records: Records = {
      drafts: list(r.drafts, 'drafts', draft),
      attempts: list(r.attempts, 'attempts', attempt),
      progress: list(r.progress, 'progress', progress),
      activity: list(r.activity, 'activity', activity),
      settings: list(r.settings, 'settings', setting),
      passDays: r.passDays === undefined ? [] : list(r.passDays, 'passDays', passDay),
    }
    unique(records.drafts, recordKey, 'drafts')
    unique(records.attempts, (a) => a.attemptId, 'attempts')
    unique(records.progress, recordKey, 'progress')
    unique(records.activity, recordKey, 'activity')
    unique(records.settings, (s) => s.key, 'settings')
    unique(records.passDays, (d) => d.day, 'passDays')
    return {
      ok: true,
      backup: { format: BACKUP_FORMAT, schemaVersion: version, createdUtc: utc(top.createdUtc, 'createdUtc'), appBuild: str(top.appBuild, 'appBuild'), records },
    }
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: `This backup is damaged (${e.message}).` }
    throw e
  }
}

// ---- Merging ----

export type MergePlan = {
  /** Records to write. Everything else on the device stays as it is. */
  writes: Records
  summary: {
    /** Challenge and language pairs with a pass in the backup that this device doesn't have yet. */
    newSolves: number
    drafts: number
    attempts: number
    /** Drafts where this device has different code: the device's draft is kept. */
    draftsKept: number
  }
}

/** Two progress records for the same challenge, revision and language, combined. */
export function mergeProgress(local: Progress, incoming: Progress): Progress {
  const incomingBetter = incoming.best > local.best
  const fastest = [local.fastestSolveMs, incoming.fastestSolveMs].filter((n): n is number => n !== undefined)
  return {
    ...local,
    best: Math.max(local.best, incoming.best),
    bestAttemptId: incomingBetter ? incoming.bestAttemptId : local.bestAttemptId,
    firstPassId: local.firstPassId ?? incoming.firstPassId,
    // Counts can't be added: both may include the same submissions from an earlier import.
    submittedCount: Math.max(local.submittedCount, incoming.submittedCount),
    ...(fastest.length ? { fastestSolveMs: Math.min(...fastest) } : {}),
  }
}

/**
 * What an import changes. It only adds: work on this device is never replaced.
 * New records are added; progress keeps the better of the two; where both have
 * a different draft, activity or setting, this device's stays.
 */
export function planImport(local: Records, incoming: Records): MergePlan {
  const byKey = <T extends { challengeId: string; revision: number; language: string }>(rows: T[]) => new Map(rows.map((r) => [recordKey(r), r]))
  const localDrafts = byKey(local.drafts)
  const localProgress = byKey(local.progress)
  const localActivity = byKey(local.activity)
  const localAttempts = new Set(local.attempts.map((a) => a.attemptId))
  const localSettings = new Set(local.settings.map((s) => s.key))

  const drafts = incoming.drafts.filter((d) => !localDrafts.has(recordKey(d)))
  const draftsKept = incoming.drafts.filter((d) => {
    const mine = localDrafts.get(recordKey(d))
    return mine !== undefined && mine.source !== d.source
  }).length
  // An attempt id seen before is the same submission (ids are random UUIDs): keep this device's copy.
  const attempts = incoming.attempts.filter((a) => !localAttempts.has(a.attemptId))
  let newSolves = 0
  const progress: Progress[] = []
  for (const p of incoming.progress) {
    const mine = localProgress.get(recordKey(p))
    if (p.best === 100 && (mine?.best ?? 0) < 100) newSolves++
    const merged = mine ? mergeProgress(mine, p) : p
    if (!mine || JSON.stringify(merged) !== JSON.stringify(mine)) progress.push(merged)
  }
  const activity = incoming.activity.filter((a) => !localActivity.has(recordKey(a)))
  const settings = incoming.settings.filter((s) => !localSettings.has(s.key))
  // Pass days only add up: the streak counts days from either device.
  const localDays = new Set(local.passDays.map((d) => d.day))
  const passDays = incoming.passDays.filter((d) => !localDays.has(d.day))

  return {
    writes: { drafts, attempts, progress, activity, settings, passDays },
    summary: { newSolves, drafts: drafts.length, attempts: attempts.length, draftsKept },
  }
}

/** True when the import would change nothing. */
export function isEmptyPlan(plan: MergePlan): boolean {
  return Object.values(plan.writes).every((rows: unknown[]) => rows.length === 0)
}
