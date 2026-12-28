import { classCaseProblem, validateClassEntry, voidMethods, type ClassEntry } from './classes.ts'
import { checkRows, queryModel, validateDataset, QUERY_MODELS, type QueryModelId } from './query.ts'
import { TIMER_DECLARATIONS, scriptCaseProblem, validateScriptEntry, validateTypesEntry, type ScriptEntry, type TypesEntry } from './scripts.ts'
import { isNamespace } from './usings.ts'
import { MIN_SIZE_RATIO, SCALING_GOALS, type Scaling } from './scaling.ts'
import { HELPER_DECLARATIONS, checkValue, codecOf, helpersFor, parseType, type Codec, type ValueType } from './types.ts'

export const LANGUAGES = ['csharp', 'java', 'javascript', 'python', 'sql', 'typescript'] as const
/** The languages a query lab may offer: EF Core in C#, or plain SQL. */
export const QUERY_LANGUAGES: readonly Language[] = ['csharp', 'sql']
export type Language = (typeof LANGUAGES)[number]
export const DIFFICULTIES = ['tutorial', 'basics', 'easy', 'medium', 'hard', 'boss'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]
export const TRACKS = ['algorithms', 'javascript', 'query-labs'] as const
export type Track = (typeof TRACKS)[number]
export const COMPARATORS = ['exact'] as const
export type ComparatorKind = (typeof COMPARATORS)[number]
export const CASE_GROUPS = ['example', 'submit'] as const
export type CaseGroup = (typeof CASE_GROUPS)[number]

export type Parameter = { name: string; type: string }

/** A function over plain values: every algorithms challenge. */
export type FunctionEntry = { kind: 'function'; name: string; parameters: Parameter[]; returns: string }
/**
 * A query lab. In C#, the learner's method takes the model's DbContext and
 * returns `IQueryable<returns>`, where `returns` is one of the model's DTOs.
 * In SQL, the learner writes one SELECT whose columns are that DTO's, in order.
 * Each case's single argument is a dataset to seed. See query.ts.
 */
export type QueryEntry = {
  kind: 'query'
  name: string
  model: QueryModelId
  returns: string
  /**
   * The DbSet the starter's query starts from, when the brief names it (`Products`), or null
   * when choosing it is part of the exercise: the starter then lists the sets to choose from.
   */
  startFrom: string | null
  /**
   * A list lab: the method returns `List<returns>` and may load data itself, but
   * must still run one SQL command. It teaches the N+1 problem, which a method
   * that must return a query can't show (docs/brief/05-query-labs.md).
   */
  returnsList?: true
}

export type ChallengeMeta = {
  schemaVersion: 1
  id: string
  revision: number
  track: Track
  title: string
  summary: string
  aliases: string[]
  difficulty: Difficulty
  topics: string[]
  languages: Language[]
  entry: FunctionEntry | QueryEntry | ClassEntry | ScriptEntry | TypesEntry
  comparison: { kind: ComparatorKind }
  /** A Lucide icon name (kebab-case) for the catalogue; without it, the main topic's icon. */
  icon?: string
  /** C# namespaces learners may not use here, e.g. `System.Linq` for "implement it yourself". */
  bannedNamespaces?: string[]
  /**
   * Opt-in scaling note (scaling.ts): the statement's complexity goal and two
   * cases with the same kind of input at two sizes. Function challenges only.
   */
  scaling?: Scaling
  provenance:
    | { kind: 'original'; licence: string }
    | { kind: 'adapted'; licence: string; source: string; notes: string }
}

export type TestCase = { id: string; group: CaseGroup; args: unknown[]; expected: unknown }

export type Problem = { path: string; message: string }

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const IDENT = /^[a-zA-Z_][a-zA-Z0-9_]*$/
const LICENCES = ['MIT', 'CC-BY-4.0']

type Rec = Record<string, unknown>
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)

class Collector {
  problems: Problem[] = []
  add(path: string, message: string) {
    this.problems.push({ path, message })
  }
  keys(path: string, value: Rec, required: string[], optional: string[] = []) {
    for (const key of required) if (!Object.hasOwn(value, key)) this.add(`${path}.${key}`, 'is required')
    for (const key of Object.keys(value))
      if (!required.includes(key) && !optional.includes(key)) this.add(`${path}.${key}`, 'is not a known field')
  }
  string(path: string, value: unknown, opts: { max: number; pattern?: RegExp }): value is string {
    if (typeof value !== 'string' || value.trim() === '') return this.add(path, 'must be a non-empty string'), false
    if (value.length > opts.max) return this.add(path, `must be at most ${opts.max} characters`), false
    if (opts.pattern && !opts.pattern.test(value)) return this.add(path, `must match ${opts.pattern}`), false
    return true
  }
  oneOf<T extends string>(path: string, value: unknown, allowed: readonly T[]): value is T {
    if (typeof value !== 'string' || !allowed.includes(value as T))
      return this.add(path, `must be one of ${allowed.join(', ')}`), false
    return true
  }
  stringList(path: string, value: unknown, opts: { max: number; pattern?: RegExp; min?: number }) {
    if (!Array.isArray(value)) return this.add(path, 'must be an array'), false
    if (value.length < (opts.min ?? 0)) this.add(path, `needs at least ${opts.min} entries`)
    const seen = new Set<string>()
    value.forEach((v, i) => {
      if (this.string(`${path}[${i}]`, v, opts)) {
        if (seen.has(v)) this.add(`${path}[${i}]`, 'is duplicated')
        seen.add(v)
      }
    })
    return true
  }
}

/** Validates challenge.json. Unknown fields are errors, so typos never pass silently. */
export function validateMeta(value: unknown, folderId?: string): { meta: ChallengeMeta | null; problems: Problem[] } {
  const c = new Collector()
  if (!isRec(value)) return { meta: null, problems: [{ path: '$', message: 'must be an object' }] }
  c.keys('$', value, [
    'schemaVersion', 'id', 'revision', 'track', 'title', 'summary', 'aliases', 'difficulty',
    'topics', 'languages', 'entry', 'comparison', 'provenance',
  ], ['bannedNamespaces', 'icon', 'scaling'])
  if (value.schemaVersion !== 1) c.add('$.schemaVersion', 'must be 1')
  if (c.string('$.id', value.id, { max: 64, pattern: ID }) && folderId && value.id !== folderId)
    c.add('$.id', `must match its folder name "${folderId}"`)
  if (!Number.isSafeInteger(value.revision) || (value.revision as number) < 1) c.add('$.revision', 'must be a positive integer')
  c.oneOf('$.track', value.track, TRACKS)
  c.string('$.title', value.title, { max: 80 })
  c.string('$.summary', value.summary, { max: 160 })
  c.stringList('$.aliases', value.aliases, { max: 60 })
  c.oneOf('$.difficulty', value.difficulty, DIFFICULTIES)
  c.stringList('$.topics', value.topics, { max: 40, pattern: ID, min: 1 })
  if (Array.isArray(value.languages)) {
    if (value.languages.length === 0) c.add('$.languages', 'needs at least one language')
    value.languages.forEach((l, i) => c.oneOf(`$.languages[${i}]`, l, LANGUAGES))
    if (new Set(value.languages).size !== value.languages.length) c.add('$.languages', 'has duplicates')
  } else c.add('$.languages', 'must be an array')

  const entry = value.entry
  if (Array.isArray(value.languages) && value.languages.includes('sql') && !(isRec(entry) && entry.kind === 'query'))
    c.add('$.languages', 'may list sql only for a query lab')
  if (isRec(entry) && entry.kind === 'query') {
    c.keys('$.entry', entry, ['kind', 'name', 'model', 'returns', 'startFrom'], ['returnsList'])
    if (entry.returnsList !== undefined && entry.returnsList !== true) c.add('$.entry.returnsList', 'must be true, or left out')
    c.string('$.entry.name', entry.name, { max: 64, pattern: IDENT })
    if (c.oneOf('$.entry.model', entry.model, QUERY_MODELS)) {
      const model = queryModel(entry.model)
      if (typeof entry.returns !== 'string' || !Object.hasOwn(model.dtos, entry.returns))
        c.add('$.entry.returns', `must be one of ${Object.keys(model.dtos).join(', ')}`)
      const sets = model.schema.tables.map((t) => t.set)
      if (entry.startFrom !== null && !sets.includes(entry.startFrom as string))
        c.add('$.entry.startFrom', `must be one of ${sets.join(', ')}, or null when choosing the source is part of the exercise`)
    }
    if (Array.isArray(value.languages) && !value.languages.every((l) => QUERY_LANGUAGES.includes(l as Language)))
      c.add('$.languages', `may only list ${QUERY_LANGUAGES.join(' and ')} for a query lab`)
    if (value.track !== 'query-labs') c.add('$.track', 'must be "query-labs" for a query lab')
  } else if (isRec(entry) && entry.kind === 'class') {
    for (const p of validateClassEntry(entry)) c.add(p.path, p.message)
    if (value.track === 'query-labs') c.add('$.track', 'is only for query labs')
  } else if (isRec(entry) && (entry.kind === 'script' || entry.kind === 'types')) {
    for (const p of entry.kind === 'script' ? validateScriptEntry(entry) : validateTypesEntry(entry)) c.add(p.path, p.message)
    if (value.track !== 'javascript') c.add('$.track', `must be "javascript" for a ${entry.kind} challenge`)
    const allowed = entry.kind === 'script' ? ['javascript', 'typescript'] : ['typescript']
    if (Array.isArray(value.languages) && !value.languages.every((l) => allowed.includes(l as string)))
      c.add('$.languages', `may only list ${allowed.join(' and ')} for a ${entry.kind} challenge`)
  } else if (isRec(entry)) {
    c.keys('$.entry', entry, ['kind', 'name', 'parameters', 'returns'])
    if (entry.kind !== 'function') c.add('$.entry.kind', 'must be "function", "class", "query", "script" or "types"')
    if (value.track === 'query-labs') c.add('$.track', 'is only for query labs')
    c.string('$.entry.name', entry.name, { max: 64, pattern: IDENT })
    if (Array.isArray(entry.parameters)) {
      const names = new Set<string>()
      entry.parameters.forEach((p, i) => {
        const path = `$.entry.parameters[${i}]`
        if (!isRec(p)) return c.add(path, 'must be an object')
        c.keys(path, p, ['name', 'type'])
        if (c.string(`${path}.name`, p.name, { max: 64, pattern: IDENT })) {
          if (names.has(p.name)) c.add(`${path}.name`, 'is duplicated')
          names.add(p.name)
        }
        if (typeof p.type !== 'string' || !parseType(p.type)) c.add(`${path}.type`, 'is not a supported type')
      })
    } else c.add('$.entry.parameters', 'must be an array')
    if (typeof entry.returns !== 'string' || !parseType(entry.returns)) c.add('$.entry.returns', 'is not a supported type')
  } else c.add('$.entry', 'must be an object')

  if (isRec(value.comparison)) {
    c.keys('$.comparison', value.comparison, ['kind'])
    c.oneOf('$.comparison.kind', value.comparison.kind, COMPARATORS)
  } else c.add('$.comparison', 'must be an object')

  // Whether the icon exists is checked by the content package, which has the icon set.
  if (value.icon !== undefined) c.string('$.icon', value.icon, { max: 64, pattern: ID })
  if (value.bannedNamespaces !== undefined) {
    c.stringList('$.bannedNamespaces', value.bannedNamespaces, { max: 100, min: 1 })
    if (Array.isArray(value.bannedNamespaces))
      value.bannedNamespaces.forEach((ns, i) => {
        if (typeof ns !== 'string') return
        if (!isNamespace(ns)) c.add(`$.bannedNamespaces[${i}]`, 'must be a namespace like System.Linq')
        else if (ns === 'System') c.add(`$.bannedNamespaces[${i}]`, 'cannot be System, which every solution needs')
      })
  }

  if (value.scaling !== undefined) validateScaling(c, value.scaling, isRec(entry) && entry.kind === 'function')

  const prov = value.provenance
  if (isRec(prov)) {
    if (prov.kind === 'original') c.keys('$.provenance', prov, ['kind', 'licence'])
    else if (prov.kind === 'adapted') {
      c.keys('$.provenance', prov, ['kind', 'licence', 'source', 'notes'])
      c.string('$.provenance.source', prov.source, { max: 300, pattern: /^https:\/\// })
      c.string('$.provenance.notes', prov.notes, { max: 500 })
    } else c.add('$.provenance.kind', 'must be "original" or "adapted"')
    c.oneOf('$.provenance.licence', prov.licence, LICENCES)
  } else c.add('$.provenance', 'must be an object')

  return { meta: c.problems.length ? null : (value as ChallengeMeta), problems: c.problems }
}

function validateScaling(c: Collector, scaling: unknown, isFunction: boolean) {
  if (!isFunction) return c.add('$.scaling', 'is only for function challenges')
  if (!isRec(scaling)) return c.add('$.scaling', 'must be an object')
  c.keys('$.scaling', scaling, ['goal', 'small', 'large'])
  c.oneOf('$.scaling.goal', scaling.goal, SCALING_GOALS)
  const sizes: number[] = []
  for (const key of ['small', 'large'] as const) {
    const size = scaling[key]
    const path = `$.scaling.${key}`
    if (!isRec(size)) {
      c.add(path, 'must be an object')
      continue
    }
    c.keys(path, size, ['case', 'n'])
    c.string(`${path}.case`, size.case, { max: 64, pattern: ID })
    if (!Number.isSafeInteger(size.n) || (size.n as number) < 2) c.add(`${path}.n`, 'must be an integer of at least 2')
    else sizes.push(size.n as number)
  }
  if (sizes.length === 2 && sizes[1]! < MIN_SIZE_RATIO * sizes[0]!)
    c.add('$.scaling.large.n', `must be at least ${MIN_SIZE_RATIO} times small.n, so the two sizes are far enough apart to measure`)
}

/** Validates cases.json against a valid challenge's signature. */
export function validateCases(value: unknown, meta: ChallengeMeta): { cases: TestCase[] | null; problems: Problem[] } {
  const c = new Collector()
  if (!Array.isArray(value)) return { cases: null, problems: [{ path: '$', message: 'must be an array' }] }
  const { entry } = meta
  const paramTypes = entry.kind === 'function' ? entry.parameters.map((p) => parseType(p.type) as ValueType) : []
  const returnType = entry.kind === 'function' ? (parseType(entry.returns) as ValueType) : null
  const ids = new Set<string>()
  let examples = 0
  value.forEach((tc, i) => {
    const path = `$[${i}]`
    if (!isRec(tc)) return c.add(path, 'must be an object')
    c.keys(path, tc, ['id', 'group', 'args', 'expected'])
    if (c.string(`${path}.id`, tc.id, { max: 64, pattern: ID })) {
      if (ids.has(tc.id)) c.add(`${path}.id`, 'is duplicated')
      ids.add(tc.id)
    }
    if (c.oneOf(`${path}.group`, tc.group, CASE_GROUPS) && tc.group === 'example') examples++
    if (entry.kind === 'query') {
      if (!Array.isArray(tc.args) || tc.args.length !== 1) c.add(`${path}.args`, 'must be an array of 1 dataset')
      else {
        const problem = validateDataset(entry.model, tc.args[0], `${path}.args[0]`)
        if (problem) c.add(problem.split(':')[0]!, problem.slice(problem.indexOf(':') + 2))
      }
      const problem = checkRows(entry.model, entry.returns, tc.expected, `${path}.expected`)
      if (problem) c.add(problem.split(':')[0]!, problem.slice(problem.indexOf(':') + 2))
      return
    }
    if (entry.kind === 'class') {
      const problem = classCaseProblem(entry, tc.args, tc.expected, path)
      if (problem) c.add(problem.split(':')[0]!, problem.slice(problem.indexOf(':') + 2))
      return
    }
    if (entry.kind === 'script' || entry.kind === 'types') {
      const problem = scriptCaseProblem(entry, tc.args, tc.expected, path)
      if (problem) c.add(problem.split(':')[0]!, problem.slice(problem.indexOf(':') + 2))
      return
    }
    if (!Array.isArray(tc.args) || tc.args.length !== paramTypes.length) {
      c.add(`${path}.args`, `must be an array of ${paramTypes.length} arguments`)
    } else {
      tc.args.forEach((arg, j) => {
        const problem = checkValue(paramTypes[j]!, arg, `${path}.args[${j}]`)
        if (problem) c.add(problem.split(':')[0]!, problem.slice(problem.indexOf(':') + 2))
      })
    }
    const problem = checkValue(returnType!, tc.expected, `${path}.expected`)
    if (problem) c.add(problem.split(':')[0]!, problem.slice(problem.indexOf(':') + 2))
  })
  if (meta.scaling) {
    for (const key of ['small', 'large'] as const) {
      const id = meta.scaling[key].case
      const tc = value.find((t) => isRec(t) && t.id === id) as Rec | undefined
      if (!tc) c.add('$', `has no case "${id}", which challenge.json names as scaling.${key}`)
      else if (tc.group !== 'submit') c.add('$', `case "${id}" (scaling.${key}) must be in the "submit" group`)
    }
  }
  if (examples < 2) c.add('$', 'needs at least two cases in the "example" group')
  if (value.length - examples < 8) c.add('$', 'needs at least eight cases in the "submit" group')
  return { cases: c.problems.length ? null : (value as TestCase[]), problems: c.problems }
}

/** Challenges whose cases are code (`script`, `types`) rather than values. */
export function isCodeTested(entry: ChallengeMeta['entry']): entry is ScriptEntry | TypesEntry {
  return entry.kind === 'script' || entry.kind === 'types'
}

/** Whether the learner writes one function, which can be a declaration or an arrow function (FUNCTION_STYLES). */
export function hasFunctionStyle(meta: ChallengeMeta): boolean {
  return !(meta.entry.kind === 'class' || meta.entry.kind === 'types' || (meta.entry.kind === 'script' && meta.entry.methods))
}

/** The arguments each case passes, by name, for showing results. A query lab passes one dataset. */
export function entryParameters(meta: ChallengeMeta): Parameter[] {
  if (meta.entry.kind === 'class') return [{ name: 'constructor', type: 'arguments' }, { name: 'calls', type: 'calls' }]
  if (isCodeTested(meta.entry)) return [{ name: 'test', type: 'code' }]
  return meta.entry.kind === 'query' ? [{ name: 'dataset', type: meta.entry.model }] : meta.entry.parameters
}

/** How each argument and the result cross into the learner's code. */
export function codecsFor(meta: ChallengeMeta): { params: Codec[]; returns: Codec } {
  if (meta.entry.kind === 'query' || isCodeTested(meta.entry)) return { params: ['json'], returns: 'json' }
  if (meta.entry.kind === 'class') return { params: ['json', 'json'], returns: 'json' }
  return {
    params: meta.entry.parameters.map((p) => codecOf(parseType(p.type) as ValueType)),
    returns: codecOf(parseType(meta.entry.returns) as ValueType),
  }
}

/** Ambient TypeScript declarations for what the runner adds for this challenge: helper classes or timers ('' if none). */
export function declarationsFor(meta: ChallengeMeta): string {
  if (meta.entry.kind === 'script') return TIMER_DECLARATIONS
  if (meta.entry.kind !== 'function') return ''
  const types = [...meta.entry.parameters.map((p) => p.type), meta.entry.returns].map((t) => parseType(t) as ValueType)
  return helpersFor(types)
    .map((h) => HELPER_DECLARATIONS[h])
    .join('\n\n')
}

/**
 * What the runner needs to call the learner's code: the export or class to
 * call, how values cross, for a class, which methods return nothing, and for
 * a script, which built-ins are switched off.
 */
export function runShape(meta: ChallengeMeta): { entry: string; codecs: { params: Codec[]; returns: Codec }; classEntry?: { voidMethods: string[] }; script?: { disabled: string[] } } {
  const shape = { entry: meta.entry.name, codecs: codecsFor(meta) }
  if (meta.entry.kind === 'script') return { ...shape, script: { disabled: meta.entry.disabled ?? [] } }
  return meta.entry.kind === 'class' ? { ...shape, classEntry: { voidMethods: voidMethods(meta.entry) } } : shape
}
