import { readFile, readdir } from 'node:fs/promises'
import { basename, join, relative } from 'node:path'
import { LANGUAGES, type Problem } from '@practice/judge'
import type { GuidedPath } from './format.ts'
import type { LoadedChallenge } from './load.ts'

/** Paths live beside the tracks, one JSON file each: `challenges/paths/<id>.json`. */
export const PATHS_DIR = 'paths'

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const FIELDS = ['schemaVersion', 'id', 'title', 'summary', 'language', 'steps']

type Rec = Record<string, unknown>
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim() !== '' && v.length <= max

/**
 * Validates one path file against the challenges that loaded: unknown fields
 * are errors, and every step must name a challenge that offers the path's
 * language, once.
 */
export function validatePath(value: unknown, fileId: string, challenges: LoadedChallenge[]): { path: GuidedPath | null; problems: Problem[] } {
  const problems: Problem[] = []
  const add = (path: string, message: string) => problems.push({ path, message })
  if (!isRec(value)) return { path: null, problems: [{ path: '$', message: 'must be an object' }] }
  for (const key of FIELDS) if (!Object.hasOwn(value, key)) add(`$.${key}`, 'is required')
  for (const key of Object.keys(value)) if (!FIELDS.includes(key)) add(`$.${key}`, 'is not a known field')
  if (value.schemaVersion !== 1) add('$.schemaVersion', 'must be 1')
  if (typeof value.id !== 'string' || !ID.test(value.id)) add('$.id', `must match ${ID}`)
  else if (value.id !== fileId) add('$.id', `must match its file name "${fileId}"`)
  if (!text(value.title, 60)) add('$.title', 'must be a non-empty string of at most 60 characters')
  if (!text(value.summary, 200)) add('$.summary', 'must be a non-empty string of at most 200 characters')
  const language = value.language
  if (!(LANGUAGES as readonly unknown[]).includes(language)) add('$.language', `must be one of ${LANGUAGES.join(', ')}`)

  if (!Array.isArray(value.steps) || value.steps.length < 2) add('$.steps', 'must be an array of at least two steps')
  else {
    const seen = new Set<string>()
    value.steps.forEach((step: unknown, i) => {
      const at = `$.steps[${i}]`
      if (!isRec(step)) return add(at, 'must be an object')
      for (const key of Object.keys(step)) if (key !== 'skill' && key !== 'challenge') add(`${at}.${key}`, 'is not a known field')
      if (!text(step.skill, 40)) add(`${at}.skill`, 'must be a non-empty string of at most 40 characters')
      const id = step.challenge
      const challenge = challenges.find((c) => c.meta.id === id)
      if (typeof id !== 'string' || !challenge) add(`${at}.challenge`, `"${String(id)}" is not a challenge`)
      else if (seen.has(id)) add(`${at}.challenge`, `"${id}" is already a step`)
      else if (typeof language === 'string' && !(challenge.meta.languages as string[]).includes(language))
        add(`${at}.challenge`, `"${id}" isn't offered in ${language}`)
      if (typeof id === 'string') seen.add(id)
    })
  }
  if (problems.length) return { path: null, problems }
  const v = value as GuidedPath
  return {
    path: { id: v.id, title: v.title, summary: v.summary, language: v.language, steps: v.steps.map((s) => ({ skill: s.skill, challenge: s.challenge })) },
    problems,
  }
}

/** Loads every path in `challenges/paths/`, in file name order. A missing folder means no paths. */
export async function loadPaths(root: string, challenges: LoadedChallenge[]) {
  const dir = join(root, PATHS_DIR)
  const names = (await readdir(dir).catch(() => [] as string[])).filter((n) => !n.startsWith('.')).sort()
  const paths: GuidedPath[] = []
  const problems: (Problem & { file: string })[] = []
  for (const name of names) {
    const file = relative(root, join(dir, name)).replaceAll('\\', '/')
    if (!name.endsWith('.json')) {
      problems.push({ file, path: '$', message: 'must be a .json path file' })
      continue
    }
    let json: unknown
    try {
      json = JSON.parse(await readFile(join(dir, name), 'utf8'))
    } catch (e) {
      problems.push({ file, path: '$', message: `is not valid JSON (${(e as Error).message})` })
      continue
    }
    const result = validatePath(json, basename(name, '.json'), challenges)
    problems.push(...result.problems.map((p) => ({ ...p, file })))
    if (result.path) paths.push(result.path)
  }
  return { paths, problems }
}
