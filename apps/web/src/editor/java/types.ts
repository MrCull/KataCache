/**
 * What Java code means: the type of an expression, and what can follow a dot.
 * Where the type isn't certain it says so (`unknown`), and the editor then
 * suggests nothing, because a wrong suggestion is worse than none.
 */
import {
  OBJECT, STRING, UNKNOWN, arrayOf, classType, primitive,
  type ClassInfo, type JavaLibrary, type Member, type Type, type TypeParameter,
} from './api.ts'
import type { Expression, JavaSource, SourceClass, SourceMember, SourceTypeParameter, TypeRef, Variable } from './source.ts'

type Bindings = Map<string, Type>
/** What an expression names: a value, or (for `Math` in `Math.max`) the class itself. */
export type Meaning = { type: Type; isClass: boolean }
type Resolved = Member & { owner: string }

const BOXES: Record<string, string> = { boolean: 'Boolean', byte: 'Byte', char: 'Character', double: 'Double', float: 'Float', int: 'Integer', long: 'Long', short: 'Short' }
const WIDER: Record<string, string[]> = {
  byte: ['short', 'int', 'long', 'float', 'double'], short: ['int', 'long', 'float', 'double'], char: ['int', 'long', 'float', 'double'],
  int: ['long', 'float', 'double'], long: ['float', 'double'], float: ['double'],
}
const SOURCE = '~'
/** Work allowed for one question. Real code uses a tiny part of it. */
const MAX_STEPS = 20_000

const box = (t: Type): Type => (t.kind === 'primitive' && BOXES[t.name] ? classType(`java/lang/${BOXES[t.name]}`) : t)
const unbox = (t: Type): Type => {
  const name = t.kind === 'class' ? Object.keys(BOXES).find((k) => t.id === `java/lang/${BOXES[k]}`) : undefined
  return name ? primitive(name) : t
}

export function substitute(t: Type, bindings: Bindings): Type {
  if (t.kind === 'variable') return bindings.get(t.key) ?? t
  if (t.kind === 'array') return arrayOf(substitute(t.of, bindings))
  if (t.kind === 'class') return t.args.length ? classType(t.id, t.args.map((a) => substitute(a, bindings))) : t
  if (t.kind === 'wildcard' && t.bound) {
    const bound = substitute(t.bound, bindings)
    // `? extends (? extends X)` is `? extends X`.
    return bound.kind === 'wildcard' ? bound : { ...t, bound }
  }
  return t
}

const mentions = (t: Type, keys: ReadonlySet<string>): boolean =>
  t.kind === 'variable' ? keys.has(t.key)
  : t.kind === 'array' ? mentions(t.of, keys)
  : t.kind === 'class' ? t.args.some((a) => mentions(a, keys))
  : t.kind === 'wildcard' && t.bound !== null && mentions(t.bound, keys)

/** The type a value has when read: a wildcard's bound. */
const readable = (t: Type): Type => (t.kind === 'wildcard' ? t.bound ?? OBJECT : t)

const sameType = (a: Type, b: Type): boolean => JSON.stringify(a) === JSON.stringify(b)

export class JavaTypes {
  private readonly source: JavaSource
  private readonly library: JavaLibrary
  private readonly helpers: JavaTypes | null
  private readonly known = new Map<SourceClass, ClassInfo>()
  private readonly memo = new Map<string, Type>()
  private readonly running = new Set<string>()
  private steps = 0
  /** Counts answers cut short because they depended on themselves; those aren't remembered. */
  private cycles = 0

  /** `helpers` are classes the harness adds (ListNode, TreeNode). */
  constructor(source: JavaSource, library: JavaLibrary, helpers: JavaTypes | null = null) {
    this.source = source
    this.library = library
    this.helpers = helpers
  }

  // Classes

  classInfo(id: string): ClassInfo | undefined {
    if (!id.startsWith(SOURCE)) return this.library.get(id)
    const found = this.source.classes.find((c) => this.idOf(c) === id)
    return found ? this.infoOf(found) : this.helpers?.classInfo(id)
  }

  private idOf(c: SourceClass): string {
    // The helpers' ids can't clash with the learner's, even for a class of the same name.
    return `${SOURCE}${this.helpers ? '' : 'helper:'}${c.name}@${c.from}`
  }

  typeOfClass(c: SourceClass): Type {
    const id = this.idOf(c)
    return classType(id, c.typeParameters.map((p) => ({ kind: 'variable', name: p.name, key: `${id}:${p.name}` })))
  }

  private typeParameters(list: SourceTypeParameter[], owner: string, at: number): TypeParameter[] {
    return list.map((p) => ({ name: p.name, key: `${owner}:${p.name}`, bound: p.bound ? this.resolve(p.bound, at) : null }))
  }

  private infoOf(c: SourceClass): ClassInfo {
    const known = this.known.get(c)
    if (known) return known
    const id = this.idOf(c)
    const info: ClassInfo = { id, name: c.name, isInterface: c.kind === 'interface', isEnum: c.kind === 'enum', typeParameters: [], supers: [], members: [] }
    this.known.set(c, info)
    info.typeParameters = this.typeParameters(c.typeParameters, id, c.from)
    // Supertypes are looked up from outside the body, where the class's own nested classes aren't in scope.
    info.supers = c.supers.map((s) => this.resolve(s, c.from))
    if (c.kind === 'enum') info.supers.push(classType('java/lang/Enum', [classType(id)]))
    if (!info.supers.some((s) => s.kind === 'class' && !this.classInfo(s.id)?.isInterface)) info.supers.push(OBJECT)
    info.members = c.members.map((m) => this.memberInfo(m, id, c))
    if (c.kind === 'enum') info.members.push({ kind: 'method', name: 'values', isStatic: true, isAbstract: false, varargs: false, typeParameters: [], parameters: [], type: arrayOf(classType(id)) })
    return info
  }

  private memberInfo(m: SourceMember, owner: string, c: SourceClass): Member {
    const at = this.source.methods.find((s) => s.member === m)?.from ?? c.from + 1
    const inside = Math.max(at, c.from + 1)
    const key = this.methodKey(m, owner)
    return {
      kind: m.kind, name: m.name, isStatic: m.isStatic, isAbstract: m.isAbstract, varargs: m.varargs,
      typeParameters: this.typeParameters(m.typeParameters, key, inside),
      parameters: m.parameters.map((p) => this.resolve(p, inside)),
      type: this.resolve(m.type, inside),
    }
  }

  private methodKey(m: SourceMember, owner: string): string {
    return `${owner}#${this.source.methods.findIndex((s) => s.member === m)}`
  }

  /** The learner's classes around a position, innermost first. */
  classesAround(at: number): SourceClass[] {
    return this.source.classes.filter((c) => c.from < at && at <= c.to).sort((a, b) => b.from - a.from)
  }

  private methodsAround(at: number) {
    return this.source.methods.filter((m) => m.from <= at && at <= m.to).sort((a, b) => b.from - a.from)
  }

  /** The class a simple or qualified name stands for at a position. */
  resolveClass(name: string, at: number): string | null {
    const own = this.source.classes.filter((c) => c.name === name)
    // Prefer one declared nearest around the position; a name used twice is rare.
    const around = this.classesAround(at)
    const nearest = own.find((c) => around.includes(c)) ?? own.find((c) => around.some((a) => a.from < c.from && c.to < a.to)) ?? own[0]
    if (nearest) return this.idOf(nearest)
    const helper = this.helpers?.resolveClass(name, 0)
    if (helper?.startsWith(SOURCE)) return helper
    if (name.includes('.')) {
      const path = name.split('.')
      const outer = this.resolveClass(path[0]!, at)
      if (outer?.startsWith(SOURCE)) return this.resolveClass(path.at(-1)!, at)
      if (outer) return this.library.has([outer, ...path.slice(1)].join('$')) ? [outer, ...path.slice(1)].join('$') : null
      const id = path.join('/')
      return this.library.has(id) ? id : null
    }
    for (const imported of this.source.imports) {
      const id = imported.replaceAll('.', '/')
      if (id.endsWith(`/${name}`) && this.library.has(id)) return id
    }
    for (const prefix of this.packages()) if (this.library.has(`${prefix}/${name}`)) return `${prefix}/${name}`
    return null
  }

  private packages(): string[] {
    return ['java/lang', ...this.source.imports.filter((i) => i.endsWith('.*') && !i.startsWith('static ')).map((i) => i.slice(0, -2).replaceAll('.', '/'))]
  }

  /** Every class that can be named at a position. */
  classesInScope(): ClassInfo[] {
    const ids = new Set<string>()
    for (const c of this.source.classes) if (c.name) ids.add(this.idOf(c))
    for (const c of this.helpers?.source.classes ?? []) ids.add(this.helpers!.idOf(c))
    for (const i of this.source.imports) if (this.library.has(i.replaceAll('.', '/'))) ids.add(i.replaceAll('.', '/'))
    for (const p of this.packages()) for (const id of this.library.inPackage(p)) ids.add(id)
    return [...ids].flatMap((id) => this.classInfo(id) ?? [])
  }

  resolve(ref: TypeRef, at: number): Type {
    if (ref.kind === 'primitive') return primitive(ref.name)
    if (ref.kind === 'array') return arrayOf(this.resolve(ref.of, at))
    if (ref.kind === 'wildcard') return { kind: 'wildcard', bound: ref.bound ? this.resolve(ref.bound, at) : null, lower: ref.lower }
    for (const m of this.methodsAround(at)) {
      const owner = this.source.classes.find((c) => c.members.includes(m.member))
      if (owner && m.member.typeParameters.some((p) => p.name === ref.name)) return { kind: 'variable', name: ref.name, key: `${this.methodKey(m.member, this.idOf(owner))}:${ref.name}` }
    }
    for (const c of this.source.classes.filter((s) => s.from <= at && at <= s.to).sort((a, b) => b.from - a.from))
      if (c.typeParameters.some((p) => p.name === ref.name)) return { kind: 'variable', name: ref.name, key: `${this.idOf(c)}:${ref.name}` }
    const id = this.resolveClass(ref.name, at)
    return id ? classType(id, ref.args.map((a) => this.resolve(a, at))) : UNKNOWN
  }

  private boundOf(variable: Extract<Type, { kind: 'variable' }>): Type {
    // `java/util/Map:K` belongs to the class; `java/util/Map#3:R` to one of its methods.
    const [owner, method] = variable.key.slice(0, variable.key.lastIndexOf(':')).split('#')
    const info = this.classInfo(owner!)
    const declared = method === undefined ? info?.typeParameters : info?.members.flatMap((m) => m.typeParameters)
    return declared?.find((p) => p.key === variable.key)?.bound ?? OBJECT
  }

  /** Binds a class's type parameters to a type's arguments. A raw type's are unknown. */
  private bindingsOf(t: Extract<Type, { kind: 'class' }>, info: ClassInfo): Bindings {
    return new Map(info.typeParameters.map((p, i) => [p.key, t.args[i] ?? UNKNOWN]))
  }

  private supersOf(t: Extract<Type, { kind: 'class' }>): Type[] {
    const info = this.classInfo(t.id)
    if (!info) return []
    const bindings = this.bindingsOf(t, info)
    return info.supers.map((s) => substitute(s, bindings))
  }

  /** `t` seen as one of its supertypes: `ArrayList<String>` as `Iterable<String>`. */
  asSuper(t: Type, id: string): Extract<Type, { kind: 'class' }> | null {
    t = readable(t)
    if (t.kind === 'variable') return this.asSuper(this.boundOf(t), id)
    if (t.kind !== 'class') return null
    const seen = new Set<string>()
    const queue = [t]
    for (let next = queue.shift(); next; next = queue.shift()) {
      if (next.id === id) return next
      if (seen.has(next.id)) continue
      seen.add(next.id)
      for (const s of this.supersOf(next)) if (s.kind === 'class') queue.push(s)
    }
    return null
  }

  /** Every member of a type, its own first, with the type's arguments filled in. */
  membersOf(t: Type): Resolved[] {
    t = readable(t)
    if (t.kind === 'variable') return this.membersOf(this.boundOf(t))
    if (t.kind === 'array') {
      const plain = { isStatic: false, isAbstract: false, varargs: false, typeParameters: [], parameters: [], owner: '' }
      return [{ ...plain, kind: 'field', name: 'length', type: primitive('int') }, { ...plain, kind: 'method', name: 'clone', type: t }]
    }
    if (t.kind !== 'class') return []
    const found = new Map<string, Resolved>()
    const seen = new Set<string>()
    const queue: Extract<Type, { kind: 'class' }>[] = [t]
    for (let next = queue.shift(); next; next = queue.shift()) {
      if (seen.has(next.id)) continue
      seen.add(next.id)
      const info = this.classInfo(next.id)
      if (!info) continue
      const bindings = this.bindingsOf(next, info)
      for (const m of info.members) {
        if (m.kind === 'constructor' && next.id !== t.id) continue
        // An interface's static methods are only called on the interface itself.
        if (m.isStatic && m.kind === 'method' && info.isInterface && next.id !== t.id) continue
        const parameters = m.parameters.map((p) => substitute(p, bindings))
        const key = `${m.kind === 'method' ? 'm' : m.kind}:${m.name}(${parameters.map((p) => this.erase(p)).join()})`
        if (!found.has(key)) found.set(key, { ...m, parameters, type: substitute(m.type, bindings), owner: next.id })
      }
      for (const s of this.supersOf(next)) if (s.kind === 'class') queue.push(s)
      if (!queue.length && !seen.has('java/lang/Object')) queue.push(OBJECT as Extract<Type, { kind: 'class' }>)
    }
    return [...found.values()]
  }

  private erase(t: Type): string {
    if (t.kind === 'array') return `${this.erase(t.of)}[]`
    if (t.kind === 'class') return t.id
    return t.kind === 'primitive' ? t.name : 'java/lang/Object'
  }

  // Names

  /** The variables that can be used at a position, nearest first. */
  variablesAt(at: number): Variable[] {
    return this.source.variables.filter((v) => v.from < at && at <= v.to).sort((a, b) => b.from - a.from)
  }

  typeOfVariable(v: Variable): Type {
    return this.once(`v${v.from}:${v.name}`, () => {
      if (v.type.from === 'declaration') return this.resolve(v.type.ref, v.from)
      if (v.type.from === 'initializer') return this.typeAt(v.type.at)
      if (v.type.from === 'elements') return this.elementOf(this.typeAt(v.type.at))
      const target = this.functionOf(this.expectedAt(v.type.at))
      return target?.parameters[v.type.index] ? readable(target.parameters[v.type.index]!) : UNKNOWN
    })
  }

  private elementOf(t: Type): Type {
    t = readable(t)
    if (t.kind === 'array') return t.of
    const iterable = this.asSuper(t, 'java/lang/Iterable')
    return iterable?.args[0] ? readable(iterable.args[0]) : UNKNOWN
  }

  private meaningOfName(name: string, at: number): Meaning | null {
    const around = this.classesAround(at)
    if (name === 'this' || name === 'super') {
      const own = around[0] && this.typeOfClass(around[0])
      if (!own) return null
      return { type: name === 'this' ? own : (own.kind === 'class' && this.supersOf(own)[0]) || OBJECT, isClass: false }
    }
    const variable = this.variablesAt(at).find((v) => v.name === name)
    for (const c of around) {
      if (variable && variable.from > c.from) break
      const field = this.membersOf(this.typeOfClass(c)).find((m) => m.name === name && (m.kind === 'field' || m.kind === 'enumMember'))
      if (field) return { type: field.type, isClass: false }
    }
    if (variable) return { type: this.typeOfVariable(variable), isClass: false }
    const type = this.resolve({ kind: 'named', name, args: [], diamond: false }, at)
    return type.kind === 'unknown' ? null : { type, isClass: true }
  }

  /** Runs `answer` once per key, and gives up (unknown) if it depends on itself. */
  private once(key: string, answer: () => Type): Type {
    const known = this.memo.get(key)
    if (known) return known
    if (this.running.has(key) || ++this.steps > MAX_STEPS) {
      this.cycles++
      return UNKNOWN
    }
    this.running.add(key)
    const before = this.cycles
    const type = answer()
    this.running.delete(key)
    if (this.cycles === before) this.memo.set(key, type)
    return type
  }

  // Expressions

  typeAt(start: number): Type {
    return this.typeOf(this.source.expressionAt(start))
  }

  typeOf(e: Expression): Type {
    return this.once(`e${e.start}:${e.end}`, () => {
      const meaning = this.meaningOf(e)
      return meaning && !meaning.isClass ? readable(meaning.type) : UNKNOWN
    })
  }

  meaningOf(e: Expression): Meaning | null {
    const value = (type: Type): Meaning => ({ type, isClass: false })
    switch (e.kind) {
      case 'literal':
        return value(e.type === 'string' ? STRING : e.type === 'null' ? UNKNOWN : primitive(e.type))
      case 'name':
        return this.meaningOfName(e.name, e.end - 1)
      case 'member': {
        const target = this.meaningOf(e.target)
        if (!target) {
          const path = this.dotted(e)
          const id = path && !this.meaningOfName(path.split('.')[0]!, e.start) ? this.resolveClass(path, e.start) : null
          return id ? { type: classType(id), isClass: true } : null
        }
        if (e.name === 'this' && target.isClass && target.type.kind === 'class') {
          const outer = this.classesAround(e.start).find((c) => target.type.kind === 'class' && this.idOf(c) === target.type.id)
          return outer ? value(this.typeOfClass(outer)) : null
        }
        const field = this.membersOf(target.type).find((m) => m.name === e.name && (m.kind === 'field' || m.kind === 'enumMember') && (m.isStatic || !target.isClass))
        if (field) return value(field.type)
        const nested = target.isClass ? this.resolveClass(this.dotted(e) ?? '', e.start) : null
        return nested ? { type: classType(nested), isClass: true } : null
      }
      case 'call':
      case 'new':
        return value(this.infer(e)?.type ?? UNKNOWN)
      case 'newArray':
      case 'cast':
        return value(this.resolve(e.type, e.start))
      case 'index': {
        const array = this.typeOf(e.target)
        return value(array.kind === 'array' ? array.of : UNKNOWN)
      }
      case 'conditional': {
        const [a, b] = [this.typeOf(e.then), this.typeOf(e.otherwise)]
        return value(sameType(a, b) || this.isNull(e.otherwise) ? a : this.isNull(e.then) ? b : UNKNOWN)
      }
      case 'unary':
        return value(e.operator === '!' ? primitive('boolean') : this.promote(this.typeOf(e.operand)))
      case 'binary':
        return value(this.binary(e))
      default:
        return null
    }
  }

  private isNull(e: Expression): boolean {
    return e.kind === 'literal' && e.type === 'null'
  }

  private dotted(e: Expression): string | null {
    if (e.kind === 'name') return e.name
    const target = e.kind === 'member' ? this.dotted(e.target) : null
    return target && e.kind === 'member' ? `${target}.${e.name}` : null
  }

  private promote(t: Type): Type {
    const plain = unbox(t)
    if (plain.kind !== 'primitive') return UNKNOWN
    return ['byte', 'short', 'char'].includes(plain.name) ? primitive('int') : plain
  }

  private binary(e: Extract<Expression, { kind: 'binary' }>): Type {
    if (['&&', '||', '==', '!=', '<', '>', '<=', '>='].includes(e.operator)) return primitive('boolean')
    const [a, b] = [this.typeOf(e.left), this.typeOf(e.right)]
    const isString = (t: Type) => t.kind === 'class' && t.id === 'java/lang/String'
    if (e.operator === '+' && (isString(a) || isString(b))) return STRING
    const [left, right] = [this.promote(a), this.promote(b)]
    if (left.kind !== 'primitive' || right.kind !== 'primitive') return UNKNOWN
    if (e.operator === '<<' || e.operator === '>>') return left
    return ['double', 'float', 'long', 'int', 'boolean'].map(primitive).find((t) => sameType(t, left) || sameType(t, right)) ?? UNKNOWN
  }

  // Calls

  /** The one method a functional interface asks for, with its types filled in. */
  private functionOf(t: Type): { parameters: Type[]; type: Type } | null {
    t = readable(t)
    if (t.kind !== 'class' || !this.classInfo(t.id)?.isInterface) return null
    const methods = this.membersOf(t).filter((m) => m.isAbstract && !m.isStatic && !['equals', 'hashCode', 'toString'].includes(m.name))
    const [only] = methods
    return only && methods.every((m) => m.name === only.name) ? only : null
  }

  private candidates(e: Extract<Expression, { kind: 'call' | 'new' }>): { list: Resolved[]; keys: Set<string>; result?: Type } | null {
    if (e.kind === 'new') {
      const type = this.resolve(e.type, e.start)
      if (type.kind !== 'class' || e.type.kind !== 'named') return null
      const info = this.classInfo(type.id)
      if (!info) return null
      // `new ArrayList<>(…)`: the class's own parameters are worked out like a method's.
      const open = e.type.diamond ? classType(type.id, info.typeParameters.map((p) => ({ kind: 'variable', name: p.name, key: p.key }))) : type
      return { list: this.membersOf(open).filter((m) => m.kind === 'constructor'), keys: new Set(e.type.diamond ? info.typeParameters.map((p) => p.key) : []), result: open }
    }
    const named = (m: Resolved) => m.kind === 'method' && m.name === e.name
    if (e.target) {
      const target = this.meaningOf(e.target)
      if (!target) return null
      return { list: this.membersOf(target.type).filter((m) => named(m) && (m.isStatic || !target.isClass)), keys: new Set() }
    }
    for (const c of this.classesAround(e.start)) {
      const list = this.membersOf(this.typeOfClass(c)).filter(named)
      if (list.length) return { list, keys: new Set() }
    }
    return null
  }

  /** The type of a method's parameter at `index`. With `spread`, a `T...` parameter takes single `T`s from there on. */
  private parameterAt(m: Member, index: number, spread: boolean): Type | undefined {
    const last = m.parameters.at(-1)
    return spread && last?.kind === 'array' && index >= m.parameters.length - 1 ? last.of : m.parameters[index]
  }

  /** Whether an argument could be passed for a parameter. Unknown types could. */
  private accepts(parameter: Type, argument: Type, boxing: boolean): boolean {
    parameter = readable(parameter)
    argument = readable(argument)
    if (parameter.kind === 'unknown' || argument.kind === 'unknown') return true
    if (parameter.kind === 'primitive') {
      const from = boxing ? unbox(argument) : argument
      return from.kind === 'primitive' && (from.name === parameter.name || !!WIDER[from.name]?.includes(parameter.name))
    }
    if (argument.kind === 'primitive') return boxing && this.accepts(parameter, box(argument), false)
    if (parameter.kind === 'variable') return true
    if (parameter.kind === 'array') return argument.kind === 'array' && (parameter.of.kind === 'primitive' || argument.of.kind === 'primitive' ? sameType(parameter.of, argument.of) : this.accepts(parameter.of, argument.of, false))
    if (parameter.kind !== 'class') return true
    return parameter.id === 'java/lang/Object' || this.asSuper(argument, parameter.id) !== null
  }

  private fits(m: Member, e: Extract<Expression, { kind: 'call' | 'new' }>, skip: number, boxing: boolean, spread: boolean): boolean {
    return e.args.every((a, i) => {
      const parameter = this.parameterAt(m, i, spread)
      if (!parameter) return false
      if (a.kind === 'lambda') {
        const target = readable(parameter)
        return target.kind === 'variable' || this.functionOf(target)?.parameters.length === a.parameters
      }
      if (a.kind === 'methodReference') return readable(parameter).kind === 'variable' || this.functionOf(parameter) !== null
      return i === skip || this.accepts(parameter, this.typeOf(a), boxing)
    })
  }

  /** Picks the overload Java would call, ignoring the argument at `skip` (the one being asked about). */
  private overloads(list: Resolved[], e: Extract<Expression, { kind: 'call' | 'new' }>, skip: number): { methods: Resolved[]; spread: boolean } {
    const count = e.args.length
    const groups = [
      { methods: list.filter((m) => m.parameters.length === count), spread: false },
      // While an argument is being typed the rest may be missing, so longer overloads still count.
      { methods: skip >= 0 ? list.filter((m) => m.parameters.length > count) : [], spread: false },
      { methods: list.filter((m) => m.varargs && count >= m.parameters.length - 1), spread: true },
    ]
    for (const { methods, spread } of groups) {
      for (const boxing of [false, true]) {
        const fitting = methods.filter((m) => this.fits(m, e, skip, boxing, spread))
        if (!fitting.length) continue
        // The most specific one: every other could take its parameters.
        const best = fitting.filter((m) => fitting.every((o) => o === m || o.parameters.every((p, i) => !m.parameters[i] || this.accepts(p, m.parameters[i]!, false))))
        return { methods: best.length === 1 ? best : fitting, spread }
      }
    }
    return { methods: [], spread: false }
  }

  /** Learns type parameters by matching a parameter's type with an argument's. */
  private unify(parameter: Type, argument: Type, keys: ReadonlySet<string>, bindings: Bindings) {
    if (argument.kind === 'wildcard') argument = argument.bound ?? (parameter.kind === 'wildcard' ? OBJECT : UNKNOWN)
    if (argument.kind === 'unknown') return
    if (parameter.kind === 'variable') {
      if (keys.has(parameter.key) && !bindings.has(parameter.key) && !mentions(argument, keys)) bindings.set(parameter.key, box(argument))
    } else if (parameter.kind === 'wildcard') {
      if (parameter.bound) this.unify(parameter.bound, argument, keys, bindings)
    } else if (parameter.kind === 'array') {
      if (argument.kind === 'array' && argument.of.kind !== 'primitive') this.unify(parameter.of, argument.of, keys, bindings)
    } else if (parameter.kind === 'class' && mentions(parameter, keys)) {
      const found = this.asSuper(box(argument), parameter.id)
      parameter.args.forEach((p, i) => found?.args[i] && this.unify(p, found.args[i], keys, bindings))
    }
  }

  /** Learns type parameters from what the result is used for: `List<String> x = new ArrayList<>()`. */
  private unifyResult(result: Type, expected: Type, keys: ReadonlySet<string>, bindings: Bindings): void {
    expected = readable(expected)
    if (result.kind === 'variable') return this.unify(result, expected, keys, bindings)
    if (result.kind === 'array' && expected.kind === 'array') return this.unifyResult(result.of, expected.of, keys, bindings)
    if (expected.kind !== 'class') return
    this.asSuper(result, expected.id)?.args.forEach((a, i) => expected.args[i] && this.unify(a, expected.args[i], keys, bindings))
  }

  /**
   * Works out a call: its result, and (for the argument at `asked`) the type that
   * argument is expected to have. `asked` is left out of the working, because its
   * own type may depend on the answer.
   */
  private infer(e: Extract<Expression, { kind: 'call' | 'new' }>, asked = -1): { type: Type; expected: Type } | null {
    const found = this.candidates(e)
    if (!found) return null
    const { methods, spread } = this.overloads(found.list, e, asked)
    const answers = methods.map((m) => {
      const keys = new Set([...found.keys, ...m.typeParameters.map((p) => p.key)])
      const bindings: Bindings = new Map()
      const result = found.result ?? m.type
      const pending = () => [...keys].some((k) => !bindings.has(k))
      const parameter = (i: number) => this.parameterAt(m, i, spread) ?? UNKNOWN
      if (pending()) {
        e.args.forEach((a, i) => {
          if (i !== asked && a.kind !== 'lambda' && a.kind !== 'methodReference') this.unify(parameter(i), this.typeOf(a), keys, bindings)
        })
      }
      // The result's use only bears on the whole expression, not on `x()` in `x().y()`.
      if (pending() && !['.', '['].includes(this.source.text(e.end))) this.unifyResult(result, this.expectedAt(e.start), keys, bindings)
      e.args.forEach((a, i) => {
        if (i === asked || !pending() || (a.kind !== 'lambda' && a.kind !== 'methodReference')) return
        const target = this.functionOf(parameter(i))
        // `comparing(String::length)` says by itself that it compares strings.
        const named = a.kind === 'methodReference' && a.target ? this.meaningOf(a.target) : null
        if (target?.parameters[0] && named?.isClass && named.type.kind === 'class' && !this.classInfo(named.type.id)?.typeParameters.length &&
          a.kind === 'methodReference' && this.membersOf(named.type).filter((o) => o.name === a.name && o.kind === 'method').every((o) => !o.isStatic) && a.name !== 'new')
          this.unify(target.parameters[0], named.type, keys, bindings)
        if (target && mentions(target.type, keys)) this.unify(target.type, this.resultOfFunction(a, target.parameters.map((p) => substitute(p, bindings))), keys, bindings)
      })
      // Whatever is still open isn't known.
      for (const k of keys) if (!bindings.has(k)) bindings.set(k, UNKNOWN)
      return { type: substitute(result, bindings), expected: asked < 0 ? UNKNOWN : substitute(parameter(asked), bindings) }
    })
    const [first] = answers
    if (!first) return found.result && !found.list.length && !found.keys.size ? { type: found.result, expected: UNKNOWN } : null
    const agree = (pick: (a: { type: Type; expected: Type }) => Type) => (answers.every((a) => sameType(pick(a), pick(first))) ? pick(first) : UNKNOWN)
    return { type: agree((a) => a.type), expected: agree((a) => a.expected) }
  }

  /** What a lambda or method reference gives back. */
  private resultOfFunction(e: Expression, parameters: Type[]): Type {
    if (e.kind === 'lambda') {
      if (e.body) return this.typeOf(e.body)
      const at = this.returnsIn(e.bodyStart, e.end)
      return at === null ? UNKNOWN : this.typeAt(at)
    }
    if (e.kind !== 'methodReference') return UNKNOWN
    const target = e.type ? { type: this.resolve(e.type, e.start), isClass: true } : e.target && this.meaningOf(e.target)
    if (!target) return UNKNOWN
    if (e.name === 'new') return target.type.kind === 'class' && this.classInfo(target.type.id)?.typeParameters.length && !target.type.args.length ? UNKNOWN : target.type
    // `String::length` is called on the first parameter, whose type arguments are the known ones.
    const from = target.isClass && parameters[0] && target.type.kind === 'class' ? this.asSuper(parameters[0], target.type.id) ?? target.type : target.type
    const results = this.membersOf(from).filter((m) => m.kind === 'method' && m.name === e.name && !m.typeParameters.length)
      .filter((m) => m.parameters.length === parameters.length - (target.isClass && !m.isStatic ? 1 : 0))
      .map((m) => m.type)
    return results[0] && results.every((r) => sameType(r, results[0]!)) ? results[0] : UNKNOWN
  }

  /** The first value returned by a `{ … }` body itself, not by a lambda inside it. */
  private returnsIn(from: number, to: number): number | null {
    for (let i = from; i < to; i++) if (this.source.text(i) === 'return' && this.functionAround(i) === from) return i + 1
    return null
  }

  /** The `{` of the lambda or method body around a token, or null. */
  private functionAround(i: number): number | null {
    for (let open = this.source.enclosing[i] ?? -1; open >= 0; open = this.source.enclosing[open] ?? -1) {
      if (this.source.text(open) !== '{') continue
      if (this.source.text(open - 1) === '->' || this.source.methods.some((m) => m.body === open)) return open
    }
    return null
  }

  /** The type that the expression starting at `start` is wanted as, from what surrounds it. */
  expectedAt(start: number): Type {
    return this.once(`x${start}`, () => {
      const before = this.source.text(start - 1)
      if (before === '(' || before === ',') {
        const open = before === '(' ? start - 1 : this.source.enclosing[start] ?? -1
        const call = this.source.callAt(open)
        if (call?.kind === 'call' || call?.kind === 'new') {
          const asked = call.args.findIndex((a) => a.start === start)
          return asked < 0 ? UNKNOWN : this.infer(call, asked)?.expected ?? UNKNOWN
        }
        return before === '(' && !this.source.isName(open - 1) ? this.expectedAt(open) : UNKNOWN
      }
      if (before === '=') {
        const at = this.source.receiverStart(start - 1)
        const target = at === null ? null : this.source.chain(at, (e) => e.end === start - 1)
        if (target?.kind === 'name') {
          const declared = this.source.variables.find((v) => v.from === start - 2)
          if (declared) return declared.type.from === 'declaration' ? this.typeOfVariable(declared) : UNKNOWN
        }
        return target?.end === start - 1 ? this.typeOf(target) : UNKNOWN
      }
      if (before === 'return') {
        const open = this.functionAround(start - 1)
        if (open === null) return UNKNOWN
        if (this.source.text(open - 1) === '->') return this.lambdaResult(open - 1)
        const method = this.source.methods.find((m) => m.body === open)
        return method ? this.resolve(method.member.type, open) : UNKNOWN
      }
      return before === '->' ? this.lambdaResult(start - 1) : UNKNOWN
    })
  }

  private lambdaResult(arrow: number): Type {
    const start = this.source.lambdaStart(arrow)
    return start === null ? UNKNOWN : this.functionOf(this.expectedAt(start))?.type ?? UNKNOWN
  }

  // Text

  /** A type as Java writes it: `Map<String, Integer>`. */
  describe(t: Type): string {
    switch (t.kind) {
      case 'primitive': return t.name
      case 'array': return `${this.describe(t.of)}[]`
      case 'variable': return t.name
      case 'wildcard': return t.bound ? this.describe(t.bound) : '?'
      case 'unknown': return '?'
      case 'class': {
        const name = this.classInfo(t.id)?.name ?? t.id.slice(t.id.lastIndexOf('/') + 1).replaceAll('$', '.')
        return t.args.length ? `${name}<${t.args.map((a) => this.describe(a)).join(', ')}>` : name
      }
    }
  }
}
