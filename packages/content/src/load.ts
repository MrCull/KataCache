import { readFile, readdir, stat } from 'node:fs/promises'
import { basename, dirname, join, relative } from 'node:path'
import {
  validateCases,
  validateMeta,
  type ChallengeMeta,
  type Language,
  type Problem,
  type TestCase,
} from '@practice/judge'
import { iconExists } from './icons.ts'
import { loadPaths } from './paths.ts'

export type LoadedChallenge = {
  dir: string
  meta: ChallengeMeta
  cases: TestCase[]
  problem: string
  hints: string[]
  explanation: string
  references: Partial<Record<Language, string>>
  /** Deliberately wrong JS solutions that must fail at least one case. */
  wrong: { file: string; source: string }[]
  /** Other correct JS solutions (e.g. the natural recursive one) that must also pass every case. */
  accepted: { file: string; source: string }[]
  /** Correct but too slow JS solutions that the scaling note must flag (challenges with `scaling` only). */
  slow: { file: string; source: string }[]
  /** The same for C# (`checks/*.cs`), run by challenge:check:csharp. */
  wrongCs: { file: string; source: string }[]
  acceptedCs: { file: string; source: string }[]
}

export type LoadResult = { challenge: LoadedChallenge | null; problems: (Problem & { file: string })[] }

const REFERENCE_FILES: Record<Language, string> = {
  csharp: 'solution.cs',
  javascript: 'solution.js',
  typescript: 'solution.ts',
}

const RAW_HTML = /<\/?[a-z][a-z0-9-]*(\s[^>]*)?>/i

/** Recursively finds every folder that contains a challenge.json. */
export async function findChallengeDirs(root: string): Promise<string[]> {
  const found: string[] = []
  async function walk(dir: string) {
    const entries = await readdir(dir, { withFileTypes: true })
    if (entries.some((e) => e.isFile() && e.name === 'challenge.json')) found.push(dir)
    for (const e of entries) if (e.isDirectory() && !e.name.startsWith('.')) await walk(join(dir, e.name))
  }
  await walk(root)
  return found.sort()
}

async function readText(path: string): Promise<string | null> {
  try {
    return (await readFile(path, 'utf8')).replace(/\r\n/g, '\n')
  } catch {
    return null
  }
}

/** Splits a numbered Markdown list ("1. …") into separate progressive hints. */
export function parseHints(markdown: string): string[] {
  return markdown
    .split(/^\d+\.\s+/m)
    .map((s) => s.trim())
    .filter(Boolean)
}

export async function loadChallenge(root: string, dir: string): Promise<LoadResult> {
  const problems: LoadResult['problems'] = []
  const rel = (f: string) => relative(root, join(dir, f)).replaceAll('\\', '/')
  const add = (file: string, list: Problem[]) => problems.push(...list.map((p) => ({ ...p, file: rel(file) })))

  let metaJson: unknown
  let casesJson: unknown
  try {
    metaJson = JSON.parse((await readText(join(dir, 'challenge.json'))) ?? '')
  } catch (e) {
    add('challenge.json', [{ path: '$', message: `is not valid JSON (${(e as Error).message})` }])
    return { challenge: null, problems }
  }
  const { meta, problems: metaProblems } = validateMeta(metaJson, basename(dir))
  add('challenge.json', metaProblems)
  if (!meta) return { challenge: null, problems }

  if (meta.icon !== undefined && !iconExists(meta.icon))
    add('challenge.json', [{ path: '$.icon', message: `"${meta.icon}" is not a Lucide icon (see lucide.dev/icons)` }])

  const trackDir = basename(dirname(dir))
  if (trackDir !== meta.track) add('challenge.json', [{ path: '$.track', message: `folder is under "${trackDir}"` }])

  try {
    casesJson = JSON.parse((await readText(join(dir, 'cases.json'))) ?? '')
  } catch (e) {
    add('cases.json', [{ path: '$', message: `is missing or not valid JSON (${(e as Error).message})` }])
    return { challenge: null, problems }
  }
  const { cases, problems: caseProblems } = validateCases(casesJson, meta)
  add('cases.json', caseProblems)

  const markdown: Record<string, string> = {}
  for (const file of ['problem.md', 'hints.md', 'explanation.md']) {
    const text = await readText(join(dir, file))
    if (text === null || !text.trim()) add(file, [{ path: '$', message: 'is required and must not be empty' }])
    else if (RAW_HTML.test(text)) add(file, [{ path: '$', message: 'must not contain raw HTML' }])
    else markdown[file] = text
  }

  const references: LoadedChallenge['references'] = {}
  for (const language of meta.languages) {
    const file = `reference/${REFERENCE_FILES[language]}`
    const text = await readText(join(dir, file))
    if (text === null) add(file, [{ path: '$', message: `is required because "${language}" is declared` }])
    else references[language] = text
  }

  const wrong: LoadedChallenge['wrong'] = []
  const accepted: LoadedChallenge['accepted'] = []
  const wrongCs: LoadedChallenge['wrongCs'] = []
  const acceptedCs: LoadedChallenge['acceptedCs'] = []
  const slow: LoadedChallenge['slow'] = []
  const checksDir = join(dir, 'checks')
  if ((await stat(checksDir).catch(() => null))?.isDirectory()) {
    for (const name of (await readdir(checksDir)).sort()) {
      if (/^slow-[a-z0-9-]+\.js$/.test(name)) {
        if (!meta.scaling) add(`checks/${name}`, [{ path: '$', message: 'needs "scaling" in challenge.json' }])
        else slow.push({ file: rel(`checks/${name}`), source: (await readText(join(checksDir, name)))! })
        continue
      }
      const match = /^(wrong|accepted)-[a-z0-9-]+\.(js|cs)$/.exec(name)
      const list = !match ? null : match[2] === 'js' ? (match[1] === 'wrong' ? wrong : accepted) : match[1] === 'wrong' ? wrongCs : acceptedCs
      if (match?.[2] === 'cs' && !meta.languages.includes('csharp')) add(`checks/${name}`, [{ path: '$', message: 'needs "csharp" in languages' }])
      else if (match?.[2] === 'js' && !meta.languages.includes('javascript')) add(`checks/${name}`, [{ path: '$', message: 'needs "javascript" in languages' }])
      else if (list) list.push({ file: rel(`checks/${name}`), source: (await readText(join(checksDir, name)))! })
      else add(`checks/${name}`, [{ path: '$', message: 'must be named wrong-<name>.js|cs, accepted-<name>.js|cs or slow-<name>.js' }])
    }
  }

  // Scaffolds are full of TODO markers; refuse them until they're filled in.
  for (const file of ['challenge.json', 'cases.json', 'problem.md', 'hints.md', 'explanation.md', 'reference/solution.cs', 'reference/solution.js', 'reference/solution.ts']) {
    const text = await readText(join(dir, file))
    if (text && /\bTODO\b|"todo-|"todo"/i.test(text)) add(file, [{ path: '$', message: 'still contains TODO placeholders' }])
  }

  if (problems.length || !cases) return { challenge: null, problems }
  const hints = parseHints(markdown['hints.md']!)
  if (hints.length === 0) add('hints.md', [{ path: '$', message: 'must be a numbered list of hints' }])
  if (problems.length) return { challenge: null, problems }
  return {
    challenge: {
      dir,
      meta,
      cases,
      problem: markdown['problem.md']!,
      hints,
      explanation: markdown['explanation.md']!,
      references,
      wrong,
      accepted,
      slow,
      wrongCs,
      acceptedCs,
    },
    problems,
  }
}

export async function loadAll(root: string) {
  const dirs = await findChallengeDirs(root)
  const results = await Promise.all(dirs.map((d) => loadChallenge(root, d)))
  const challenges = results.flatMap((r) => (r.challenge ? [r.challenge] : []))
  const problems = results.flatMap((r) => r.problems)
  const seen = new Map<string, string>()
  for (const c of challenges) {
    for (const key of [c.meta.id, ...c.meta.aliases.map((a) => a.toLowerCase())]) {
      const other = seen.get(key)
      if (other && other !== c.meta.id)
        problems.push({ file: relative(root, c.dir), path: '$', message: `"${key}" collides with ${other}` })
      seen.set(key, c.meta.id)
    }
  }
  const paths = await loadPaths(root, challenges)
  problems.push(...paths.problems)
  return { challenges, paths: paths.paths, problems }
}
