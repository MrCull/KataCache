import { createHash } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { starters, type ChallengeMeta, type Difficulty, type Language, type TestCase, type Track } from '@practice/judge'
import type { LoadedChallenge } from './load.ts'

export const CONTENT_FORMAT = 1

/** Everything the workspace needs for one challenge revision. Immutable once published. */
export type ChallengePack = {
  format: typeof CONTENT_FORMAT
  meta: ChallengeMeta
  problem: string
  hints: string[]
  explanation: string
  cases: TestCase[]
  starters: Record<Language, string>
}

/** One row of the catalogue. Small enough to load all at once for search. */
export type IndexEntry = {
  id: string
  revision: number
  track: Track
  title: string
  summary: string
  aliases: string[]
  difficulty: Difficulty
  topics: string[]
  languages: Language[]
  pack: string
}

export type ContentIndex = { format: typeof CONTENT_FORMAT; challenges: IndexEntry[] }

const DIFFICULTY_ORDER: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 }

export function toPack(c: LoadedChallenge): ChallengePack {
  return {
    format: CONTENT_FORMAT,
    meta: c.meta,
    problem: c.problem,
    hints: c.hints,
    explanation: c.explanation,
    cases: c.cases,
    starters: starters(c.meta),
  }
}

/**
 * Writes `index.json` and one content-addressed pack per challenge.
 * New challenge folders appear in the catalogue with no other edits.
 */
export async function buildContent(challenges: LoadedChallenge[], outDir: string): Promise<ContentIndex> {
  await rm(outDir, { recursive: true, force: true })
  await mkdir(join(outDir, 'packs'), { recursive: true })
  const entries: IndexEntry[] = []
  for (const c of challenges) {
    const json = JSON.stringify(toPack(c))
    const hash = createHash('sha256').update(json).digest('hex').slice(0, 12)
    const pack = `packs/${c.meta.id}.r${c.meta.revision}.${hash}.json`
    await writeFile(join(outDir, pack), json)
    const { id, revision, track, title, summary, aliases, difficulty, topics, languages } = c.meta
    entries.push({ id, revision, track, title, summary, aliases, difficulty, topics, languages, pack })
  }
  entries.sort((a, b) => DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty] || a.title.localeCompare(b.title))
  const index: ContentIndex = { format: CONTENT_FORMAT, challenges: entries }
  await writeFile(join(outDir, 'index.json'), JSON.stringify(index))
  return index
}
