/**
 * Class-style challenges (design exercises such as an LRU cache or a prefix
 * tree): the learner writes a class, and each case constructs it and calls its
 * methods in order. Browser-safe (no Node APIs).
 *
 * In challenge.json:
 *   "entry": { "kind": "class", "name": "LruCache",
 *              "constructor": [{ "name": "capacity", "type": "int32" }],
 *              "methods": [{ "name": "get", "parameters": [...], "returns": "int32" },
 *                          { "name": "put", "parameters": [...], "returns": "void" }] }
 *
 * In cases.json, `args` is `[constructorArgs, calls]`, where each call is
 * `[method, ...args]`, and `expected` holds one result per call (`null` for a
 * void method):
 *   "args": [[2], [["put", 1, 10], ["get", 1]]], "expected": [null, 10]
 *
 * Both runners drive the calls and report `{ results }`, or, when a call
 * throws, `{ results, error: { call, message } }` with the results so far
 * (call 0 is the constructor, calls count from 1). The judge compares the
 * results call by call and names the first one that differs.
 */
import type { Parameter, Problem } from './challenge.ts'
import type { Language } from './challenge.ts'
import { checkValue, csType, parseType, placeholderValue, pyType, snakeCase, tsType, type ValueType } from './types.ts'

export type Method = { name: string; parameters: Parameter[]; returns: string }
export type ClassEntry = { kind: 'class'; name: string; constructor: Parameter[]; methods: Method[] }

/** A call in a case: the method's name, then its arguments. */
export type Call = [string, ...unknown[]]
export type ClassReport = { results: unknown[]; error?: { call: number; message: string } }

/** Most calls one case may make: enough for a timing case, small enough for the 2 MiB request limit. */
export const MAX_CALLS = 20_000
export const VOID = 'void'

const CLASS_NAME = /^[A-Z][A-Za-z0-9]*$/
const MEMBER = /^[a-z][A-Za-z0-9]*$/
/** Members every JavaScript object already has, or that the runners use. */
const RESERVED = new Set(['constructor', 'toString', 'valueOf', 'hasOwnProperty', 'isPrototypeOf', 'propertyIsEnumerable', 'toLocaleString', 'equals', 'getHashCode', 'getType'])

type Rec = Record<string, unknown>
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Class members take and return plain values: no lists or trees, which would need a codec per call. */
function memberType(text: unknown): ValueType | null {
  const type = typeof text === 'string' ? parseType(text) : null
  return type?.kind === 'json' ? type : null
}

function keys(problems: Problem[], path: string, value: Rec, allowed: string[]) {
  for (const key of allowed) if (!Object.hasOwn(value, key)) problems.push({ path: `${path}.${key}`, message: 'is required' })
  for (const key of Object.keys(value)) if (!allowed.includes(key)) problems.push({ path: `${path}.${key}`, message: 'is not a known field' })
}

function parameters(problems: Problem[], path: string, value: unknown) {
  if (!Array.isArray(value)) return problems.push({ path, message: 'must be an array' })
  const names = new Set<string>()
  value.forEach((p, i) => {
    const at = `${path}[${i}]`
    if (!isRec(p)) return problems.push({ path: at, message: 'must be an object' })
    keys(problems, at, p, ['name', 'type'])
    if (typeof p.name !== 'string' || !/^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(p.name)) problems.push({ path: `${at}.name`, message: 'must be an identifier' })
    else if (names.has(p.name)) problems.push({ path: `${at}.name`, message: 'is duplicated' })
    else names.add(p.name)
    if (!memberType(p.type)) problems.push({ path: `${at}.type`, message: 'must be a plain value type (boolean, int32, string or arrays of them)' })
  })
}

/** Problems with a class entry in challenge.json (the shape is otherwise checked by validateMeta). */
export function validateClassEntry(entry: Rec): Problem[] {
  const problems: Problem[] = []
  keys(problems, '$.entry', entry, ['kind', 'name', 'constructor', 'methods'])
  if (typeof entry.name !== 'string' || !CLASS_NAME.test(entry.name) || entry.name.length > 64)
    problems.push({ path: '$.entry.name', message: 'must be a PascalCase class name, like LruCache' })
  if (Object.hasOwn(entry, 'constructor')) parameters(problems, '$.entry.constructor', entry.constructor)
  const methods = entry.methods
  if (!Array.isArray(methods) || methods.length === 0) {
    problems.push({ path: '$.entry.methods', message: 'needs at least one method' })
    return problems
  }
  const names = new Set<string>()
  methods.forEach((m, i) => {
    const at = `$.entry.methods[${i}]`
    if (!isRec(m)) return problems.push({ path: at, message: 'must be an object' })
    keys(problems, at, m, ['name', 'parameters', 'returns'])
    if (typeof m.name !== 'string' || !MEMBER.test(m.name) || m.name.length > 64)
      problems.push({ path: `${at}.name`, message: 'must be a camelCase method name, like get' })
    else if (RESERVED.has(m.name)) problems.push({ path: `${at}.name`, message: 'is a name every object already has; pick another' })
    else if (names.has(m.name)) problems.push({ path: `${at}.name`, message: 'is duplicated' })
    else names.add(m.name)
    parameters(problems, `${at}.parameters`, m.parameters)
    if (m.returns !== VOID && !memberType(m.returns))
      problems.push({ path: `${at}.returns`, message: 'must be "void" or a plain value type' })
  })
  return problems
}

const t = (text: string) => parseType(text) as ValueType

function argsProblem(params: Parameter[], args: unknown, path: string): string | null {
  if (!Array.isArray(args) || args.length !== params.length) return `${path}: must be an array of ${params.length} arguments`
  for (let i = 0; i < params.length; i++) {
    const problem = checkValue(t(params[i]!.type), args[i], `${path}[${i}]`)
    if (problem) return problem
  }
  return null
}

/** The first problem with one case's args and expected results, as "path: message", or null. */
export function classCaseProblem(entry: ClassEntry, args: unknown, expected: unknown, path: string): string | null {
  if (!Array.isArray(args) || args.length !== 2) return `${path}.args: must be [constructorArgs, calls]`
  const ctor = argsProblem(entry.constructor, args[0], `${path}.args[0]`)
  if (ctor) return ctor
  const calls = args[1]
  if (!Array.isArray(calls) || calls.length === 0) return `${path}.args[1]: must be a non-empty array of calls`
  if (calls.length > MAX_CALLS) return `${path}.args[1]: must make at most ${MAX_CALLS} calls`
  if (!Array.isArray(expected) || expected.length !== calls.length) return `${path}.expected: must be an array with one result per call (${calls.length})`
  for (let i = 0; i < calls.length; i++) {
    const call = calls[i] as unknown
    const at = `${path}.args[1][${i}]`
    if (!Array.isArray(call) || typeof call[0] !== 'string') return `${at}: must be ["method", ...args]`
    const method = entry.methods.find((m) => m.name === call[0])
    if (!method) return `${at}[0]: must be one of ${entry.methods.map((m) => m.name).join(', ')}`
    if (call.length !== method.parameters.length + 1) return `${at}: ${method.name} takes ${method.parameters.length} argument${method.parameters.length === 1 ? '' : 's'}`
    for (let j = 0; j < method.parameters.length; j++) {
      const problem = checkValue(t(method.parameters[j]!.type), call[j + 1], `${at}[${j + 1}]`)
      if (problem) return problem
    }
    const result = expected[i]
    if (method.returns === VOID) {
      if (result !== null) return `${path}.expected[${i}]: must be null, because ${method.name} returns nothing`
    } else {
      const wrong = checkValue(t(method.returns), result, `${path}.expected[${i}]`)
      if (wrong) return wrong
    }
  }
  return null
}

/** `get(1, "a")`: a call as the learner reads it, with the method named for their language. */
export function callText(call: readonly unknown[], language?: Language): string {
  const name = String(call[0])
  const named = language === 'csharp' ? pascalName(name) : language === 'python' ? snakeCase(name) : name
  return `${named}(${call.slice(1).map((a) => JSON.stringify(a)).join(', ')})`
}

/** `new LruCache(2)`, or `LruCache(2)` in Python. */
export function constructorText(entry: ClassEntry, args: readonly unknown[], language?: Language): string {
  return `${language === 'python' ? '' : 'new '}${entry.name}(${args.map((a) => JSON.stringify(a)).join(', ')})`
}

/** Validates the runner's report for a class case. Returns an explanation when it isn't one. */
export function parseClassReport(value: unknown): ClassReport | string {
  if (!isRec(value) || !Array.isArray(value.results)) return 'The runner returned something other than call results.'
  const { error } = value
  if (error === undefined) return { results: value.results }
  if (!isRec(error) || !Number.isSafeInteger(error.call) || typeof error.message !== 'string')
    return 'The runner returned a malformed error.'
  return { results: value.results, error: { call: error.call as number, message: error.message } }
}

export type ClassJudgement = {
  verdict: 'passed' | 'wrong-answer' | 'invalid-output' | 'error'
  actual?: unknown[]
  detail?: string
  /** The call that went wrong: 0 for the constructor, then from 1. */
  failedCall?: number
}

/**
 * Judges one class case: every call's result must match, in order. The detail
 * names the first call that differs, so the learner can find it in the table.
 */
export function judgeClassCase(entry: ClassEntry, args: unknown[], expected: unknown, value: unknown): ClassJudgement {
  const report = parseClassReport(value)
  if (typeof report === 'string') return { verdict: 'invalid-output', detail: report }
  const calls = args[1] as Call[]
  const wanted = expected as unknown[]
  const { results, error } = report
  if (results.length > calls.length || (!error && results.length !== calls.length))
    return { verdict: 'invalid-output', actual: results, detail: `The runner reported ${results.length} results for ${calls.length} calls.` }
  for (let i = 0; i < results.length; i++) {
    const method = entry.methods.find((m) => m.name === calls[i]![0])!
    const label = `Call ${i + 1}, ${callText(calls[i]!)}`
    if (method.returns !== VOID) {
      const problem = checkValue(t(method.returns), results[i])
      if (problem) return { verdict: 'invalid-output', actual: results, failedCall: i + 1, detail: `${label}: ${problem.replace(/^\$: /, '')}` }
    }
    if (!deepEqualJson(wanted[i], results[i]))
      return { verdict: 'wrong-answer', actual: results, failedCall: i + 1, detail: `${label}: expected ${JSON.stringify(wanted[i])}, got ${JSON.stringify(results[i])}.` }
  }
  if (error) {
    const where = error.call === 0 ? 'The constructor' : `Call ${error.call}, ${callText(calls[error.call - 1] ?? ['?'])},`
    return { verdict: 'error', actual: results, failedCall: error.call, detail: `${where} threw an error.\n\n${error.message}` }
  }
  return { verdict: 'passed', actual: results }
}

/** Member values are plain JSON without objects (see memberType), so equal text means equal values. */
function deepEqualJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/** The methods whose results the runner ignores (they return nothing). */
export function voidMethods(entry: ClassEntry): string[] {
  return entry.methods.filter((m) => m.returns === VOID).map((m) => m.name)
}

// ---------------------------------------------------------------------------
// Starters

const pascalName = (name: string) => name.charAt(0).toUpperCase() + name.slice(1)
const TODO = '// Your code here'

function tsReturn(returns: string): string {
  return returns === VOID ? 'void' : tsType(t(returns))
}

function csReturn(returns: string): string {
  return returns === VOID ? 'void' : csType(t(returns))
}

export function classStarter(entry: ClassEntry, language: 'javascript' | 'typescript' | 'csharp' | 'python'): string {
  if (language === 'python') return pythonClassStarter(entry)
  /** The body's lines: the TODO, then a placeholder result so the starter compiles and runs. */
  const body = (returns?: string) => [TODO, ...(returns && returns !== VOID ? [`return ${placeholderValue(t(returns), language)}${language === 'csharp' ? ';' : ''}`] : [])]
  if (language === 'csharp') {
    const member = (head: string, returns?: string) => `    ${head}\n    {\n${body(returns).map((l) => `        ${l}`).join('\n')}\n    }`
    const params = (ps: Parameter[]) => ps.map((p) => `${csType(t(p.type))} ${p.name}`).join(', ')
    const members = [
      member(`public ${entry.name}(${params(entry.constructor)})`),
      ...entry.methods.map((m) => member(`public ${csReturn(m.returns)} ${pascalName(m.name)}(${params(m.parameters)})`, m.returns)),
    ]
    return `using System;\n\npublic class ${entry.name}\n{\n${members.join('\n\n')}\n}\n`
  }
  const ts = language === 'typescript'
  const params = (ps: Parameter[]) => ps.map((p) => (ts ? `${p.name}: ${tsType(t(p.type))}` : p.name)).join(', ')
  const jsdoc = (ps: Parameter[], returns?: string) => {
    if (ts) return ''
    const lines = [...ps.map((p) => `   * @param {${tsType(t(p.type))}} ${p.name}`), ...(returns ? [`   * @returns {${tsReturn(returns)}}`] : [])]
    return lines.length ? `  /**\n${lines.join('\n')}\n   */\n` : ''
  }
  const block = (returns?: string) => `{\n${body(returns).map((l) => `    ${l}`).join('\n')}\n  }`
  const members = [
    `${jsdoc(entry.constructor)}  constructor(${params(entry.constructor)}) ${block()}`,
    ...entry.methods.map((m) => `${jsdoc(m.parameters, m.returns)}  ${m.name}(${params(m.parameters)})${ts ? `: ${tsReturn(m.returns)}` : ''} ${block(m.returns)}`),
  ]
  return `export class ${entry.name} {\n${members.join('\n\n')}\n}\n`
}

/** Python: snake_case members with type hints. A method that returns nothing ends in `pass`. */
function pythonClassStarter(entry: ClassEntry): string {
  const params = (ps: Parameter[]) => ['self', ...ps.map((p) => `${snakeCase(p.name)}: ${pyType(t(p.type))}`)].join(', ')
  const member = (head: string, returns?: string) =>
    `    def ${head}:\n        # Your code here\n        ${returns && returns !== VOID ? `return ${placeholderValue(t(returns), 'python')}` : 'pass'}`
  const members = [
    member(`__init__(${params(entry.constructor)})`),
    ...entry.methods.map((m) => member(`${snakeCase(m.name)}(${params(m.parameters)}) -> ${m.returns === VOID ? 'None' : pyType(t(m.returns))}`, m.returns)),
  ]
  return `class ${entry.name}:\n${members.join('\n\n')}\n`
}

// ---------------------------------------------------------------------------
// C#

/**
 * The C# that drives one case: `Calls.Run` (in CSHARP_HELPERS) constructs the
 * learner's class, which sits inside `solution`, then calls each method.
 */
export function csharpClassInvocation(entry: ClassEntry, solution: string): string {
  const decode = (ps: Parameter[], from: number) => ps.map((p, i) => `Codec.Json<${csType(t(p.type))}>(c[${i + from}])`).join(', ')
  const arms = entry.methods.map((m) => {
    const call = `o.${pascalName(m.name)}(${decode(m.parameters, 1)})`
    return `"${m.name}" => ${m.returns === VOID ? `Calls.Void(() => ${call})` : `Codec.Out(${call})`},`
  })
  return `Calls.Run(a, c => new ${solution}.${entry.name}(${decode(entry.constructor, 0)}), (o, c) => c[0].GetString() switch
        {
            ${arms.join('\n            ')}
            _ => throw new System.InvalidOperationException("${entry.name} has no method " + c[0].GetString()),
        })`
}

/** Drives class cases in C#; part of CSHARP_HELPERS, so it has the harness's usings. */
export const CSHARP_CALLS = `
public static class Calls
{
    public static JsonNode Run<T>(JsonElement[] a, Func<JsonElement[], T> create, Func<T, JsonElement[], JsonNode?> call)
    {
        var results = new JsonArray();
        T target;
        try { target = create(a[0].EnumerateArray().ToArray()); }
        catch (Exception e) { return Failed(results, 0, e); }
        var calls = a[1].EnumerateArray().ToArray();
        for (int i = 0; i < calls.Length; i++)
        {
            JsonNode? value;
            try { value = call(target, calls[i].EnumerateArray().ToArray()); }
            catch (Exception e) { return Failed(results, i + 1, e); }
            results.Add(value);
        }
        return new JsonObject { ["results"] = results };
    }

    public static JsonNode? Void(Action action)
    {
        action();
        return null;
    }

    static JsonNode Failed(JsonArray results, int call, Exception e) => new JsonObject
    {
        ["results"] = results,
        ["error"] = new JsonObject { ["call"] = call, ["message"] = $"{e.GetType().Name}: {e.Message}\\n{e.StackTrace}".Trim() },
    };
}
`
