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
  /** The same for TypeScript (`checks/*.ts`): a types challenge's mistakes and other answers. */
  wrongTs: { file: string; source: string }[]
  acceptedTs: { file: string; source: string }[]
  /** The same for SQL (`checks/*.sql`), on query labs. */
  wrongSql: { file: string; source: string }[]
  acceptedSql: { file: string; source: string }[]
  /** A language's own problem, hints and explanation (`problem.sql.md` and so on), where its wording differs from the main files'. */
  texts: Partial<Record<Language, LanguageText>>
}

export type LanguageText = { problem: string; hints: string[]; explanation: string }

/**
 * Languages whose learners need their own wording. A query lab's main files
 * describe the EF Core task, so its SQL version needs `problem.sql.md`,
 * `hints.sql.md` and `explanation.sql.md`.
 */
const OWN_TEXT: readonly Language[] = ['sql']

export type LoadResult = { challenge: LoadedChallenge | null; problems: (Problem & { file: string })[] }

const REFERENCE_FILES: Record<Language, string> = {
  csharp: 'solution.cs',
  javascript: 'solution.js',
  java: 'solution.java',
  python: 'solution.py',
  sql: 'solution.sql',
  typescript: 'solution.ts',
}

const TEXT_FILES = ['problem', 'hints', 'explanation'] as const

/** The language each kind of check file is written in. */
const CHECK_LANGUAGES = { js: 'javascript', ts: 'typescript', cs: 'csharp', sql: 'sql' } as const satisfies Record<string, Language>

/** Fenced and inline code is shown as written, so `Promise<string>` in it isn't HTML. */
const withoutCode = (markdown: string) => markdown.replace(/^```[\s\S]*?^```/gm, '').replace(/(`+)(?!`)[\s\S]*?[^`]\1(?!`)/g, '')
const RAW_HTML = /<\/?[a-z][a-z0-9-]*(\s[^>]*)?>/i

/** C# and EF Core words a SQL learner should never be shown. */
const CSHARP_WORDING = /\b(EF Core|EF|Entity Framework|LINQ|DbSet|DbContext|IQueryable|Skip and Take)\b/

/** The first C# or EF Core term in text a SQL learner reads, or null. */
export function csharpWording(text: string): string | null {
  return CSHARP_WORDING.exec(text)?.[1] ?? null
}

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

/** A script case may write its test as a list of lines, so cases.json stays readable. */
function joinTestCode(cases: unknown) {
  if (!Array.isArray(cases)) return
  for (const tc of cases as { args?: unknown }[]) {
    const args = tc?.args
    if (Array.isArray(args) && Array.isArray(args[0]) && args[0].every((l) => typeof l === 'string')) args[0] = args[0].join('\n')
  }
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
  if (meta.entry.kind === 'script') joinTestCode(casesJson)
  const { cases, problems: caseProblems } = validateCases(casesJson, meta)
  add('cases.json', caseProblems)

  const markdown: Record<string, string> = {}
  const ownText = OWN_TEXT.filter((l) => meta.languages.includes(l) && meta.languages.length > 1)
  const textFiles = [...TEXT_FILES.map((f) => `${f}.md`), ...ownText.flatMap((l) => TEXT_FILES.map((f) => `${f}.${l}.md`))]
  for (const file of textFiles) {
    const text = await readText(join(dir, file))
    if (text === null || !text.trim()) add(file, [{ path: '$', message: 'is required and must not be empty' }])
    else if (RAW_HTML.test(withoutCode(text))) add(file, [{ path: '$', message: 'must not contain raw HTML' }])
    else markdown[file] = text
  }

  // The summary shows in every language, and the SQL files only in SQL, so neither may talk about EF Core.
  if (meta.languages.includes('sql')) {
    const sqlTexts: [string, string, string][] = [['challenge.json', '$.summary', meta.summary]]
    for (const f of TEXT_FILES) if (markdown[`${f}.sql.md`]) sqlTexts.push([`${f}.sql.md`, '$', markdown[`${f}.sql.md`]!])
    for (const [file, path, text] of sqlTexts) {
      const term = csharpWording(text)
      if (term) add(file, [{ path, message: `mentions "${term}", but SQL learners read it` }])
    }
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
  const wrongTs: LoadedChallenge['wrongTs'] = []
  const acceptedTs: LoadedChallenge['acceptedTs'] = []
  const wrongSql: LoadedChallenge['wrongSql'] = []
  const acceptedSql: LoadedChallenge['acceptedSql'] = []
  const slow: LoadedChallenge['slow'] = []
  const checksDir = join(dir, 'checks')
  if ((await stat(checksDir).catch(() => null))?.isDirectory()) {
    for (const name of (await readdir(checksDir)).sort()) {
      if (/^slow-[a-z0-9-]+\.js$/.test(name)) {
        if (!meta.scaling) add(`checks/${name}`, [{ path: '$', message: 'needs "scaling" in challenge.json' }])
        else slow.push({ file: rel(`checks/${name}`), source: (await readText(join(checksDir, name)))! })
        continue
      }
      const match = /^(wrong|accepted)-[a-z0-9-]+\.(js|ts|cs|sql)$/.exec(name)
      if (!match) {
        add(`checks/${name}`, [{ path: '$', message: 'must be named wrong-<name>.js|ts|cs|sql, accepted-<name>.js|ts|cs|sql or slow-<name>.js' }])
        continue
      }
      const kind = match[1] as 'wrong' | 'accepted'
      const extension = match[2] as keyof typeof CHECK_LANGUAGES
      const lists = { js: { wrong, accepted }, ts: { wrong: wrongTs, accepted: acceptedTs }, cs: { wrong: wrongCs, accepted: acceptedCs }, sql: { wrong: wrongSql, accepted: acceptedSql } }
      const language = CHECK_LANGUAGES[extension]
      if (!meta.languages.includes(language)) add(`checks/${name}`, [{ path: '$', message: `needs "${language}" in languages` }])
      else lists[extension][kind].push({ file: rel(`checks/${name}`), source: (await readText(join(checksDir, name)))! })
    }
  }

  // Scaffolds are full of TODO markers; refuse them until they're filled in.
  for (const file of ['challenge.json', 'cases.json', ...textFiles, ...Object.values(REFERENCE_FILES).map((f) => `reference/${f}`)]) {
    const text = await readText(join(dir, file))
    if (text && /\bTODO\b|"todo-|"todo"/i.test(text)) add(file, [{ path: '$', message: 'still contains TODO placeholders' }])
  }

  if (problems.length || !cases) return { challenge: null, problems }
  const hints = parseHints(markdown['hints.md']!)
  if (hints.length === 0) add('hints.md', [{ path: '$', message: 'must be a numbered list of hints' }])
  const texts: LoadedChallenge['texts'] = {}
  for (const language of ownText) {
    const own = parseHints(markdown[`hints.${language}.md`]!)
    if (own.length === 0) add(`hints.${language}.md`, [{ path: '$', message: 'must be a numbered list of hints' }])
    texts[language] = { problem: markdown[`problem.${language}.md`]!, hints: own, explanation: markdown[`explanation.${language}.md`]! }
  }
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
      wrongTs,
      acceptedTs,
      wrongSql,
      acceptedSql,
      texts,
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
