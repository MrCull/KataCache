import type { GuidedPath, IndexEntry } from '@practice/content'
import type { Progress } from '../storage/db.ts'

export type { GuidedPath }

export type PathStep = { skill: string; entry: IndexEntry; solved: boolean }

/** Where a learner is on a path: each step and whether it's solved, and the first one that isn't. */
export type PathProgress = {
  path: GuidedPath
  steps: PathStep[]
  solved: number
  /** The first unsolved step, or null once every step is solved. */
  next: PathStep | null
}

/**
 * Reads a path's progress from the learner's per-language progress: a step is
 * solved when its current revision scored 100 in the path's language. Paths
 * keep nothing of their own, so they work with existing progress and backups.
 */
export function pathProgress(path: GuidedPath, entries: IndexEntry[], progress: Progress[]): PathProgress {
  const steps = path.steps.flatMap(({ skill, challenge }) => {
    const entry = entries.find((e) => e.id === challenge)
    if (!entry) return []
    const solved = progress.some((p) => p.challengeId === entry.id && p.revision === entry.revision && p.language === path.language && p.best === 100)
    return [{ skill, entry, solved }]
  })
  return { path, steps, solved: steps.filter((s) => s.solved).length, next: steps.find((s) => !s.solved) ?? null }
}

/** The path a challenge is a step of, in this language, if any. */
export function pathFor(paths: GuidedPath[], challengeId: string, language: string): GuidedPath | null {
  return paths.find((p) => p.language === language && p.steps.some((s) => s.challenge === challengeId)) ?? null
}
