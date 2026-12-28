/**
 * JavaScript and TypeScript challenges whose tests are code, for ideas a
 * plain-value signature can't express: callbacks, closures, promises, timers
 * and objects (`script`), and types themselves (`types`, TypeScript only).
 * Browser-safe (no Node APIs). See docs/decisions/2026-12-28-javascript-challenges.md.
 *
 * A script case's one argument is a short JavaScript test. It can use the
 * learner's function or class by name, `await`, and `wait(ms)`, and returns a
 * value to compare with `expected`:
 *   "args": ["const add = once((a, b) => a + b)\nreturn [add(1, 2), add(5, 5)]"], "expected": [3, 3]
 *
 * A types case's one argument is a type that uses the learner's, and
 * `expected` is the type it must be exactly, or null when it must not compile:
 *   "args": ["MyPick<{ id: number; name: string }, 'id'>"], "expected": "{ id: number }"
 */
import type { Parameter, Problem } from './challenge.ts'
import type { FunctionStyle } from './starters.ts'

/** Parameter and return types here are TypeScript, as written in the starter. */
type Signature = { parameters: Parameter[]; returns: string; /** The expression the starter returns; left out when it returns nothing. */ placeholder?: string }

/** The learner writes a function (`parameters`) or a class with no constructor arguments (`methods`). */
export type ScriptEntry = {
  kind: 'script'
  name: string
  /** Built-ins the learner is asked to write, such as `Promise.all`: calling one throws an error that says so. */
  disabled?: string[]
} & ((Signature & { typeParameters?: string; methods?: undefined }) | { methods: ({ name: string } & Signature)[] })

export type TypesEntry = {
  kind: 'types'
  name: string
  /** With angle brackets: `<T, K extends keyof T>`. */
  typeParameters: string
  /** Built-in types the learner is asked to write, such as `Pick`: using one is a compile error that says so. */
  banned?: string[]
}

type Rec = Record<string, unknown>
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '' && !v.includes('\n') && v.length <= 300

/** A path to a built-in function: `Promise.all`, `Array.prototype.flat`. */
export const BUILT_IN = /^[A-Z][A-Za-z]*(?:\.[a-z][A-Za-z]*)+$/

function keys(problems: Problem[], path: string, value: Rec, required: string[], optional: string[] = []) {
  for (const key of required) if (!Object.hasOwn(value, key)) problems.push({ path: `${path}.${key}`, message: 'is required' })
  for (const key of Object.keys(value)) if (!required.includes(key) && !optional.includes(key)) problems.push({ path: `${path}.${key}`, message: 'is not a known field' })
}

function signature(problems: Problem[], path: string, value: Rec) {
  if (!text(value.returns)) problems.push({ path: `${path}.returns`, message: 'must be a TypeScript type on one line' })
  if (value.placeholder !== undefined && !text(value.placeholder)) problems.push({ path: `${path}.placeholder`, message: 'must be an expression on one line' })
  if (value.placeholder === undefined && value.returns !== 'void') problems.push({ path: `${path}.placeholder`, message: 'is required unless it returns void' })
  if (!Array.isArray(value.parameters)) return problems.push({ path: `${path}.parameters`, message: 'must be an array' })
  value.parameters.forEach((p, i) => {
    const at = `${path}.parameters[${i}]`
    if (!isRec(p)) return problems.push({ path: at, message: 'must be an object' })
    keys(problems, at, p, ['name', 'type'])
    if (typeof p.name !== 'string' || !/^(\.\.\.)?[a-z][A-Za-z0-9]{0,63}$/.test(p.name)) problems.push({ path: `${at}.name`, message: 'must be an identifier' })
    if (!text(p.type)) problems.push({ path: `${at}.type`, message: 'must be a TypeScript type on one line' })
  })
}

function list(problems: Problem[], path: string, value: unknown, pattern: RegExp, what: string) {
  if (value === undefined) return
  if (!Array.isArray(value) || value.length === 0 || !value.every((v) => typeof v === 'string' && pattern.test(v))) problems.push({ path, message: `must be a list of ${what}` })
}

/** Problems with a script entry in challenge.json. */
export function validateScriptEntry(entry: Rec): Problem[] {
  const problems: Problem[] = []
  const isClass = entry.methods !== undefined
  if (isClass) keys(problems, '$.entry', entry, ['kind', 'name', 'methods'], ['disabled'])
  else keys(problems, '$.entry', entry, ['kind', 'name', 'parameters', 'returns'], ['typeParameters', 'placeholder', 'disabled'])
  if (typeof entry.name !== 'string' || !(isClass ? /^[A-Z][A-Za-z0-9]{0,63}$/ : /^[a-z][A-Za-z0-9]{0,63}$/).test(entry.name))
    problems.push({ path: '$.entry.name', message: `must be a ${isClass ? 'PascalCase class' : 'camelCase function'} name` })
  list(problems, '$.entry.disabled', entry.disabled, BUILT_IN, 'built-in functions like Promise.all')
  if (!isClass) {
    if (entry.typeParameters !== undefined && !(text(entry.typeParameters) && /^<[^<>(){}]+>$/.test(entry.typeParameters)))
      problems.push({ path: '$.entry.typeParameters', message: 'must be type parameters in angle brackets, like <T>' })
    signature(problems, '$.entry', entry)
  } else if (!Array.isArray(entry.methods) || entry.methods.length === 0) problems.push({ path: '$.entry.methods', message: 'needs at least one method' })
  else {
    entry.methods.forEach((m, i) => {
      const at = `$.entry.methods[${i}]`
      if (!isRec(m)) return problems.push({ path: at, message: 'must be an object' })
      keys(problems, at, m, ['name', 'parameters', 'returns'], ['placeholder'])
      if (typeof m.name !== 'string' || !/^[a-z][A-Za-z0-9]{0,63}$/.test(m.name)) problems.push({ path: `${at}.name`, message: 'must be a camelCase method name' })
      signature(problems, at, m)
    })
  }
  return problems
}

/** Problems with a types entry in challenge.json. */
export function validateTypesEntry(entry: Rec): Problem[] {
  const problems: Problem[] = []
  keys(problems, '$.entry', entry, ['kind', 'name', 'typeParameters'], ['banned'])
  if (typeof entry.name !== 'string' || !/^[A-Z][A-Za-z0-9]{0,63}$/.test(entry.name)) problems.push({ path: '$.entry.name', message: 'must be a PascalCase type name' })
  if (!text(entry.typeParameters) || !/^<.+>$/.test(entry.typeParameters)) problems.push({ path: '$.entry.typeParameters', message: 'must be type parameters in angle brackets, like <T>' })
  list(problems, '$.entry.banned', entry.banned, /^[A-Z][A-Za-z]*$/, 'built-in types like Pick')
  return problems
}

/** Values a script can return: JSON, without the numbers JSON can't write. */
export function isJson(value: unknown): boolean {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true
  if (typeof value === 'number') return Number.isFinite(value)
  return Array.isArray(value) ? value.every(isJson) : isRec(value) && Object.values(value).every(isJson)
}

/** The first problem with one case's args and expected value, as "path: message", or null. */
export function scriptCaseProblem(entry: ScriptEntry | TypesEntry, args: unknown, expected: unknown, path: string): string | null {
  if (!Array.isArray(args) || args.length !== 1 || typeof args[0] !== 'string' || !args[0].trim()) return `${path}.args: must be an array of 1 piece of test code`
  const code = args[0]
  if (!new RegExp(`\\b${entry.name}\\b`).test(code)) return `${path}.args[0]: must use ${entry.name}`
  if (entry.kind === 'script') {
    if (!/\breturn\b/.test(code)) return `${path}.args[0]: must return the value to compare`
    return isJson(expected) ? null : `${path}.expected: must be JSON`
  }
  if (code.includes('\n')) return `${path}.args[0]: must be a type on one line`
  return expected === null || text(expected) ? null : `${path}.expected: must be a type on one line, or null when the type must not compile`
}

// ---------------------------------------------------------------------------
// Starters

const TODO = '// Your code here'
/** A returned function type needs brackets before an arrow function's own `=>`. */
const returnType = (type: string) => (type.includes('=>') && !type.startsWith('(') ? `(${type})` : /^\(.*\) =>/.test(type) ? `(${type})` : type)

function jsdoc(s: Signature, typeParameters: string | undefined, pad = ''): string {
  // `<T, R>` becomes one @template line each, without any constraint.
  const templates = (typeParameters?.slice(1, -1).split(',') ?? []).map((t) => ` * @template ${t.trim().split(' ')[0]}`)
  const lines = [
    ...templates,
    ...s.parameters.map((p) => ` * @param {${p.name.startsWith('...') ? `...${p.type.replace(/\[\]$/, '')}` : p.type}} ${p.name.replace('...', '')}`),
    ` * @returns {${s.returns}}`,
  ]
  return ['/**', ...lines, ' */'].map((l) => `${pad}${l}\n`).join('')
}

const params = (s: Signature, ts: boolean) => s.parameters.map((p) => (ts ? `${p.name}: ${p.type}` : p.name)).join(', ')

export function scriptStarter(entry: ScriptEntry, language: 'javascript' | 'typescript', style: FunctionStyle): string {
  const ts = language === 'typescript'
  const body = (s: Signature, pad: string) => `{\n${pad}  ${TODO}\n${s.placeholder === undefined ? '' : `${pad}  return ${s.placeholder}\n`}${pad}}`
  if (entry.methods) {
    const members = entry.methods.map((m) => `${ts ? '' : jsdoc(m, undefined, '  ')}  ${m.name}(${params(m, ts)})${ts ? `: ${m.returns}` : ''} ${body(m, '  ')}`)
    return `export class ${entry.name} {\n${members.join('\n\n')}\n}\n`
  }
  const head = `${ts ? (entry.typeParameters ?? '') : ''}(${params(entry, ts)})${ts ? `: ${returnType(entry.returns)}` : ''}`
  const doc = ts ? '' : jsdoc(entry, entry.typeParameters)
  return style === 'arrow'
    ? `${doc}export const ${entry.name} = ${head} => ${body(entry, '')}\n`
    : `${doc}export function ${entry.name}${head} ${body(entry, '')}\n`
}

export function typesStarter(entry: TypesEntry): string {
  return `${TODO}\nexport type ${entry.name}${entry.typeParameters} = unknown\n`
}

/** What a script challenge's code can use besides the language: the runner's timers, which run on a pretend clock. */
export const TIMER_DECLARATIONS = `declare function setTimeout(callback: (...args: any[]) => void, ms?: number, ...args: any[]): number
declare function clearTimeout(id: number | null | undefined): void
declare function setInterval(callback: (...args: any[]) => void, ms?: number, ...args: any[]): number
declare function clearInterval(id: number | null | undefined): void
declare const performance: { now(): number }`

// ---------------------------------------------------------------------------
// Checking types

/** The first use of a type the challenge bans, or null. Comments don't count. */
export function findBannedType(source: string, entry: TypesEntry): { line: number; column: number; message: string } | null {
  const code = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, (c) => c.replace(/[^\n]/g, ' '))
  for (const name of entry.banned ?? []) {
    const at = code.search(new RegExp(`(?<![\\w$.])${name}\\s*<`))
    if (at < 0) continue
    const before = code.slice(0, at).split('\n')
    return { line: before.length, column: before.at(-1)!.length + 1, message: `This challenge asks you to write ${name} yourself, so the built-in ${name} isn't allowed.` }
  }
  return null
}

/** The learner's code with two lines added per case, and where to look for each case's outcome. */
export type TypeCheck = {
  source: string
  /** `got`: the line that writes the case's type. `same`: the line that is an error unless it's the expected type. `name`: the offset of the type's name on `got`, to ask what it is. */
  cases: { caseId: string; got: number; same: number | null; name: number }[]
}

export function typeCheckFor(source: string, cases: { id: string; args: unknown[]; expected: unknown }[]): TypeCheck {
  // Two types are the same only if TypeScript can't tell these functions apart, which also tells `any` from everything else.
  let out = `${source}\nexport {}\ntype __Same<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false\n`
  let line = out.split('\n').length
  const placed: TypeCheck['cases'] = cases.map((c, i) => {
    const name = out.length + 'type '.length
    out += `type __Got${i} = ${String(c.args[0])}\n`
    const got = line++
    if (c.expected === null) return { caseId: c.id, got, same: null, name }
    out += `const __same${i}: __Same<__Got${i}, ${String(c.expected)}> = true\n`
    return { caseId: c.id, got, same: line++, name }
  })
  return { source: out, cases: placed }
}

/** What a types case came to: `error` when it didn't compile, otherwise whether it's the expected type, and what it is. */
export type TypeReport = { error: string } | { same: boolean; type: string }

export function typeReport(at: TypeCheck['cases'][number], errors: { line: number; message: string }[], type: string): TypeReport {
  const error = errors.find((e) => e.line === at.got)
  if (error) return { error: error.message }
  return { same: !errors.some((e) => e.line === at.same), type: tidyType(type) }
}

/** `type __Got0 = {\n    id: number;\n}` as a learner would write it on one line. */
export function tidyType(shown: string): string {
  return shown.replace(/^type __Got\d+ = /, '').replace(/\s+/g, ' ').replace(/; }/g, ' }').trim()
}

export type TypeJudgement = { verdict: 'passed' | 'wrong-answer' | 'invalid-output'; actual?: unknown; detail?: string }

export function judgeTypesCase(expected: unknown, value: unknown): TypeJudgement {
  if (isRec(value) && typeof value.error === 'string')
    return expected === null ? { verdict: 'passed' } : { verdict: 'wrong-answer', detail: `This didn't compile. ${value.error}` }
  if (!isRec(value) || typeof value.same !== 'boolean' || typeof value.type !== 'string') return { verdict: 'invalid-output', detail: 'The type checker returned something unexpected.' }
  if (expected === null) return { verdict: 'wrong-answer', actual: value.type, detail: 'This should be a compile error, but your type accepts it.' }
  if (value.same) return { verdict: 'passed', actual: value.type }
  return { verdict: 'wrong-answer', actual: value.type, ...(value.type === expected ? { detail: 'These look alike, but TypeScript treats them as different types.' } : {}) }
}
