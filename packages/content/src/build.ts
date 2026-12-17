import { createHash } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { starters, type Difficulty } from '@practice/judge'
import { CONTENT_FORMAT, type ChallengePack, type ContentIndex, type GuidedPath, type IndexEntry } from './format.ts'
import type { LoadedChallenge } from './load.ts'
import { loadIcon } from './icons.ts'
import { topicStyle } from './topics.ts'

const DIFFICULTY_ORDER: Record<Difficulty, number> = { 'warm-up': 0, basics: 1, easy: 2, medium: 3, hard: 4, boss: 5 }

export function toPack(c: LoadedChallenge): ChallengePack {
  return {
    format: CONTENT_FORMAT,
    meta: c.meta,
    problem: c.problem,
    hints: c.hints,
    explanation: c.explanation,
    ...(Object.keys(c.texts).length ? { texts: c.texts } : {}),
    references: c.references,
    cases: c.cases,
    starters: starters(c.meta),
  }
}

/**
 * Writes `index.json` and one content-addressed pack per challenge.
 * New challenge folders and path files appear in the catalogue with no other edits.
 */
export async function buildContent(challenges: LoadedChallenge[], paths: GuidedPath[], outDir: string): Promise<ContentIndex> {
  await rm(outDir, { recursive: true, force: true })
  await mkdir(join(outDir, 'packs'), { recursive: true })
  const entries: IndexEntry[] = []
  for (const c of challenges) {
    const json = JSON.stringify(toPack(c))
    const hash = createHash('sha256').update(json).digest('hex').slice(0, 12)
    const pack = `packs/${c.meta.id}.r${c.meta.revision}.${hash}.json`
    await writeFile(join(outDir, pack), json)
    const { id, revision, track, title, summary, aliases, difficulty, topics, languages } = c.meta
    const style = topicStyle(topics[0])
    const iconName = c.meta.icon ?? style.icon
    const icon = { name: iconName, hue: style.hue, node: await loadIcon(iconName) }
    entries.push({ id, revision, track, title, summary, aliases, difficulty, topics, languages, icon, pack })
  }
  entries.sort((a, b) => DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty] || a.title.localeCompare(b.title))
  const index: ContentIndex = { format: CONTENT_FORMAT, challenges: entries, paths }
  await writeFile(join(outDir, 'index.json'), JSON.stringify(index))
  return index
}
