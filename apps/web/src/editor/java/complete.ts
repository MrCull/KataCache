/**
 * What the Java editor suggests at the cursor: the members after a dot (or `::`),
 * otherwise the names in scope and keywords. Works from the code as it stands,
 * finished or not, and suggests nothing where it can't tell what the code means.
 */
import { JAVA_HELPERS } from '@practice/judge'
import type { ClassInfo, JavaLibrary, Member } from './api.ts'
import { JavaSource, KEYWORDS, PRIMITIVES } from './source.ts'
import { JavaTypes, type Meaning } from './types.ts'

export type JavaSuggestionKind = 'method' | 'field' | 'enumMember' | 'variable' | 'class' | 'interface' | 'enum' | 'keyword'
export type JavaSuggestion = {
  label: string
  kind: JavaSuggestionKind
  /** `put(String, Integer): Integer`. */
  detail: string
  /** Order in the list: lower first. */
  rank: number
}

const RANK = { own: 0, inherited: 1, type: 2, keyword: 3 } as const

export function completeJava(text: string, offset: number, library: JavaLibrary): JavaSuggestion[] {
  const source = new JavaSource(text)
  if (source.comments.some((c) => c.start < offset && (offset < c.end || (offset === c.end && !text.slice(c.start, c.end).endsWith('*/'))))) return []
  // The word being typed is replaced by what's picked, so look at what comes before it.
  let at = source.tokens.findIndex((t) => t.end >= offset)
  if (at < 0) at = source.tokens.length
  const current = source.tokens[at]
  if (current && current.start < offset) {
    if (current.kind === 'number') return []
    if (current.kind === 'string' || current.kind === 'char') {
      if (offset < current.end || !isClosed(current.text)) return []
      at++
    } else if (current.kind === 'symbol') at++
  }
  const types = new JavaTypes(source, library, new JavaTypes(new JavaSource(JAVA_HELPERS), library))
  const before = source.text(at - 1)
  if (['import', 'package'].includes(firstOnLine(text, offset))) return []
  if (before === '.' || before === '::') {
    const start = source.receiverStart(at - 1)
    if (start === null) return []
    const receiver = source.chain(start, (e) => e.end === at - 1)
    const meaning = receiver.end === at - 1 ? types.meaningOf(receiver) : null
    return meaning ? memberSuggestions(types, meaning, before === '::') : []
  }
  if (before === '@' || namesSomethingNew(source, at)) return []
  return scopeSuggestions(types, source, at)
}

const isClosed = (literal: string) => literal.length > 1 && literal.endsWith(literal[0]!) && !(literal.startsWith('"""') && (literal.length < 6 || !literal.endsWith('"""')))

const firstOnLine = (text: string, offset: number) => /^\s*(\w*)/.exec(text.slice(text.lastIndexOf('\n', offset - 1) + 1, offset))![1]!

/** Whether the word at `at` is a new name, as in `List<Integer> nam|`: suggesting one would get in the way. */
function namesSomethingNew(source: JavaSource, at: number): boolean {
  if (['class', 'interface', 'enum', 'record'].includes(source.text(at - 1))) return true
  for (let i = at - 1; i >= 0 && at - i < 40; i--) {
    const before = source.text(i - 1)
    if (i > 0 && !['{', '}', ';', '(', ')', ',', 'final', 'static', 'public', 'private', 'protected', '->', ':'].includes(before)) continue
    const type = source.typeAt(i)
    if (type && (type.end === at || (source.text(type.end) === '...' && type.end + 1 === at))) return true
  }
  return false
}

function memberSuggestions(types: JavaTypes, { type, isClass }: Meaning, reference: boolean): JavaSuggestion[] {
  const members = types.membersOf(type).filter((m) => m.kind !== 'constructor').filter((m) => {
    if (reference) return m.kind === 'method'
    return m.isStatic === isClass || (m.kind !== 'method' && m.isStatic && isClass)
  })
  // javac's `length` and `clone` on arrays come first by themselves; Object's methods go last everywhere.
  return collect(types, members, (m) => (m.owner === 'java/lang/Object' || ['equals', 'hashCode', 'toString'].includes(m.name) ? RANK.inherited : RANK.own))
}

/** One suggestion per name: overloads are counted, not repeated. */
function collect<M extends Member>(types: JavaTypes, members: M[], rank: (m: M) => number): JavaSuggestion[] {
  const byName = new Map<string, M[]>()
  for (const m of members) {
    const key = `${m.kind === 'method'}:${m.name}`
    byName.set(key, [...(byName.get(key) ?? []), m])
  }
  return [...byName.values()].map((group) => {
    const first = group[0]!
    const more = group.length > 1 ? ` (+${group.length - 1} more)` : ''
    return { label: first.name, kind: first.kind as JavaSuggestionKind, detail: describe(types, first) + more, rank: rank(first) }
  })
}

function describe(types: JavaTypes, m: Member): string {
  if (m.kind !== 'method') return types.describe(m.type)
  const parameters = m.parameters.map((p, i) => (m.varargs && i === m.parameters.length - 1 && p.kind === 'array' ? `${types.describe(p.of)}...` : types.describe(p)))
  return `${m.name}(${parameters.join(', ')}): ${types.describe(m.type)}`
}

const classKind = (c: ClassInfo): JavaSuggestionKind => (c.isInterface ? 'interface' : c.isEnum ? 'enum' : 'class')

function scopeSuggestions(types: JavaTypes, source: JavaSource, at: number): JavaSuggestion[] {
  const found = new Map<string, JavaSuggestion>()
  const add = (s: JavaSuggestion) => {
    const key = `${s.kind === 'method'}:${s.label}`
    if (!found.has(key)) found.set(key, s)
  }
  const classes = () => {
    for (const c of types.classesInScope()) add({ label: c.name, kind: classKind(c), detail: c.id.startsWith('java/') ? c.id.replaceAll('/', '.') : '', rank: RANK.type })
  }
  if (source.text(at - 1) === 'new') {
    classes()
    for (const p of PRIMITIVES) if (p !== 'void') add({ label: p, kind: 'keyword', detail: '', rank: RANK.keyword })
    return [...found.values()]
  }
  for (const v of types.variablesAt(at)) add({ label: v.name, kind: 'variable', detail: types.describe(types.typeOfVariable(v)), rank: RANK.own })
  for (const c of types.classesAround(at)) {
    // Object's own methods are rarely wanted without a dot.
    const members = types.membersOf(types.typeOfClass(c)).filter((m) => m.kind !== 'constructor' && m.owner !== 'java/lang/Object')
    for (const s of collect(types, members, () => RANK.own)) add(s)
  }
  classes()
  for (const k of [...KEYWORDS, ...PRIMITIVES, 'var']) add({ label: k, kind: 'keyword', detail: '', rank: RANK.keyword })
  return [...found.values()]
}
