import type { Difficulty, Language } from '@practice/judge'
import type { IndexEntry } from './catalogue.ts'
import type { Progress } from '../storage/db.ts'

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  tutorial: 'Tutorial',
  basics: 'Basics',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  boss: 'Boss',
}

/** How far a learner is through one difficulty level in one language. */
export type LevelProgress = { solved: number; total: number; solvedIds: Set<string> }

/**
 * Counts the challenges at a difficulty that offer the language, and how many are
 * solved: their current revision scored 100 in that language, as guided paths count.
 */
export function levelProgress(entries: readonly IndexEntry[], progress: readonly Progress[], language: Language, difficulty: Difficulty): LevelProgress {
  const level = entries.filter((e) => e.difficulty === difficulty && e.languages.includes(language))
  const revisions = new Map(level.map((e) => [e.id, e.revision]))
  const solvedIds = new Set(
    progress.filter((p) => p.language === language && p.best === 100 && revisions.get(p.challengeId) === p.revision).map((p) => p.challengeId),
  )
  return { solved: solvedIds.size, total: level.length, solvedIds }
}
