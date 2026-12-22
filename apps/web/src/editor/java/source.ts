/**
 * Reads Java source that is still being typed: tokens, matching brackets, the classes
 * and variables it declares and where each can be seen, and expressions on demand.
 * It never fails on broken code; what it can't read, it leaves out.
 */

export type Token = { kind: 'word' | 'number' | 'string' | 'char' | 'symbol'; text: string; start: number; end: number }

/** A type as written. Names are looked up later, from where they appear. */
export type TypeRef =
  | { kind: 'primitive'; name: string }
  | { kind: 'named'; name: string; args: TypeRef[]; diamond: boolean }
  | { kind: 'array'; of: TypeRef }
  | { kind: 'wildcard'; bound: TypeRef | null; lower: boolean }

export type SourceTypeParameter = { name: string; bound: TypeRef | null }

export type SourceMember = {
  kind: 'method' | 'field' | 'enumMember' | 'constructor'
  name: string
  isStatic: boolean
  isAbstract: boolean
  varargs: boolean
  typeParameters: SourceTypeParameter[]
  parameters: TypeRef[]
  type: TypeRef
}

/** Positions are token indexes. A class or method is in force between `from` and `to`. */
export type SourceClass = {
  name: string
  kind: 'class' | 'interface' | 'enum' | 'record' | 'anonymous'
  typeParameters: SourceTypeParameter[]
  supers: TypeRef[]
  members: SourceMember[]
  from: number
  to: number
}
/** `body` is its `{`, or null for one without a body. */
export type SourceMethod = { member: SourceMember; from: number; to: number; body: number | null }

export type Variable = {
  name: string
  from: number
  to: number
  type:
    | { from: 'declaration'; ref: TypeRef }
    /** `var x = …`: the expression starts at this token. */
    | { from: 'initializer'; at: number }
    /** `for (var x : …)`. */
    | { from: 'elements'; at: number }
    /** A lambda's parameter: the lambda starts at this token. */
    | { from: 'lambda'; at: number; index: number }
}

export type Expression = { start: number; end: number } & (
  | { kind: 'name'; name: string }
  | { kind: 'literal'; type: 'int' | 'long' | 'double' | 'float' | 'char' | 'boolean' | 'string' | 'null' }
  | { kind: 'member'; target: Expression; name: string }
  | { kind: 'call'; target: Expression | null; name: string; args: Expression[] }
  | { kind: 'new'; type: TypeRef; args: Expression[] }
  | { kind: 'newArray'; type: TypeRef }
  | { kind: 'index'; target: Expression }
  | { kind: 'cast'; type: TypeRef }
  | { kind: 'lambda'; parameters: number; body: Expression | null; bodyStart: number }
  | { kind: 'methodReference'; target: Expression | null; type: TypeRef | null; name: string }
  | { kind: 'unary'; operator: string; operand: Expression }
  | { kind: 'binary'; operator: string; left: Expression; right: Expression }
  | { kind: 'conditional'; then: Expression; otherwise: Expression }
  | { kind: 'unknown' }
)

export const PRIMITIVES = ['boolean', 'byte', 'char', 'double', 'float', 'int', 'long', 'short', 'void']
export const KEYWORDS = [
  'abstract', 'assert', 'break', 'case', 'catch', 'class', 'continue', 'default', 'do', 'else', 'enum', 'extends', 'final', 'finally',
  'for', 'if', 'implements', 'import', 'instanceof', 'interface', 'new', 'package', 'private', 'protected', 'public', 'return',
  'static', 'super', 'switch', 'this', 'throw', 'throws', 'try', 'while', 'true', 'false', 'null',
]
const RARE_KEYWORDS = ['native', 'strictfp', 'synchronized', 'transient', 'volatile', 'const', 'goto', 'yield']
const RESERVED = new Set([...PRIMITIVES, ...KEYWORDS, ...RARE_KEYWORDS])
const MODIFIERS = new Set(['public', 'private', 'protected', 'static', 'final', 'abstract', 'default', 'native', 'strictfp', 'synchronized', 'transient', 'volatile', 'sealed'])

/** Longest first. `>>` is left as two tokens, because generics close with it. */
const SYMBOLS = ['<<=', '...', '->', '::', '++', '--', '&&', '||', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '&=', '|=', '^=', '%=', '<<']

export type Tokens = { tokens: Token[]; /** Comments, by offset. */ comments: { start: number; end: number }[] }

export function tokenize(text: string): Tokens {
  const tokens: Token[] = []
  const comments: Tokens['comments'] = []
  const sticky = (re: RegExp, at: number) => {
    re.lastIndex = at
    return re.exec(text)?.[0]
  }
  const space = /\s+/y
  const comment = /\/\/[^\n]*|\/\*[^]*?(?:\*\/|$)/y
  const word = /[\p{L}_$][\p{L}\p{N}_$]*/uy
  // `1.` is a number, but in `1..` or `1.e` so is only what Java would read.
  const number = /0[xXbB][\da-fA-F_]+[lL]?|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?[fFdDlL]?/y
  const string = /"""[^]*?(?:"""|$)|"(?:\\.|[^"\\\n])*"?/y
  const char = /'(?:\\.|[^'\\\n])*'?/y
  for (let at = 0; at < text.length; ) {
    const blank = sticky(space, at)
    if (blank) {
      at += blank.length
      continue
    }
    const note = sticky(comment, at)
    if (note) {
      comments.push({ start: at, end: at + note.length })
      at += note.length
      continue
    }
    let kind: Token['kind'] = 'symbol'
    let found: string | undefined
    if ((found = sticky(word, at))) kind = 'word'
    else if ((found = sticky(number, at))) kind = 'number'
    else if ((found = sticky(string, at))) kind = 'string'
    else if ((found = sticky(char, at))) kind = 'char'
    else found = SYMBOLS.find((s) => text.startsWith(s, at)) ?? text[at]!
    tokens.push({ kind, text: found, start: at, end: at + found.length })
    at += found.length
  }
  return { tokens, comments }
}

const CLOSES: Record<string, string> = { ')': '(', ']': '[', '}': '{' }

export class JavaSource {
  readonly tokens: Token[]
  readonly comments: Tokens['comments']
  readonly imports: string[] = []
  readonly classes: SourceClass[] = []
  readonly methods: SourceMethod[] = []
  readonly variables: Variable[] = []
  /** For each bracket, its partner (or where it is taken to close, when it has none). */
  private readonly partner: number[] = []
  /** For each token, the open bracket it sits in, or -1. */
  readonly enclosing: number[] = []
  /** `{` of an anonymous class, to the class it extends. */
  private readonly anonymous = new Map<number, TypeRef>()

  constructor(text: string) {
    const { tokens, comments } = tokenize(text)
    this.tokens = tokens
    this.comments = comments
    this.matchBrackets()
    this.readFile()
  }

  text(i: number): string {
    return this.tokens[i]?.text ?? ''
  }

  /** The token after a bracket's partner. */
  private after(open: number): number {
    return (this.partner[open] ?? this.tokens.length) + 1
  }

  isName(i: number): boolean {
    const token = this.tokens[i]
    return token?.kind === 'word' && !RESERVED.has(token.text)
  }

  private matchBrackets() {
    const open: number[] = []
    this.tokens.forEach((token, i) => {
      if (token.kind === 'symbol' && token.text in CLOSES) {
        const wanted = CLOSES[token.text]!
        const at = open.findLastIndex((o) => this.text(o) === wanted)
        // A `)` or `]` can't close anything outside the block it's in.
        const block = open.findLastIndex((o) => this.text(o) === '{')
        if (at >= 0 && (wanted === '{' || at > block)) {
          // Brackets left open inside end here too.
          const inside = open.splice(at)
          for (const o of inside) this.partner[o] = i
          this.partner[i] = inside[0]!
        }
      }
      this.enclosing[i] = open.at(-1) ?? -1
      if (token.kind === 'symbol' && '([{'.includes(token.text)) open.push(i)
    })
    for (const o of open) this.partner[o] = this.tokens.length
  }

  // Types

  /** Reads a type starting at `i`. */
  typeAt(i: number): { ref: TypeRef; end: number } | null {
    i = this.skipAnnotations(i)
    let ref: TypeRef
    if (PRIMITIVES.includes(this.text(i))) ref = { kind: 'primitive', name: this.text(i++) }
    else {
      if (!this.isName(i)) return null
      let name = this.text(i++)
      let args: TypeRef[] = []
      let diamond = false
      for (;;) {
        if (this.text(i) === '<') {
          const list = this.typeArguments(i)
          if (!list) return null
          args = list.args
          diamond = args.length === 0
          i = list.end
        }
        if (this.text(i) !== '.' || !this.isName(i + 1)) break
        name += `.${this.text(i + 1)}`
        i += 2
      }
      ref = { kind: 'named', name, args, diamond }
    }
    for (; this.text(i) === '[' && this.text(i + 1) === ']'; i += 2) ref = { kind: 'array', of: ref }
    return { ref, end: i }
  }

  private typeArguments(i: number): { args: TypeRef[]; end: number } | null {
    const args: TypeRef[] = []
    i++
    if (this.text(i) === '>') return { args, end: i + 1 }
    for (;;) {
      if (this.text(i) === '?') {
        i++
        const word = this.text(i)
        if (word === 'extends' || word === 'super') {
          const bound = this.typeAt(i + 1)
          if (!bound) return null
          args.push({ kind: 'wildcard', bound: bound.ref, lower: word === 'super' })
          i = bound.end
        } else args.push({ kind: 'wildcard', bound: null, lower: false })
      } else {
        const type = this.typeAt(i)
        if (!type) return null
        args.push(type.ref)
        i = type.end
      }
      if (this.text(i) === '>') return { args, end: i + 1 }
      if (this.text(i++) !== ',') return null
    }
  }

  private typeParameters(i: number): { list: SourceTypeParameter[]; end: number } {
    const list: SourceTypeParameter[] = []
    if (this.text(i) !== '<') return { list, end: i }
    i++
    while (this.isName(i)) {
      const parameter: SourceTypeParameter = { name: this.text(i++), bound: null }
      list.push(parameter)
      if (this.text(i) === 'extends') {
        do {
          const bound = this.typeAt(i + 1)
          if (!bound) return { list, end: i + 1 }
          parameter.bound ??= bound.ref
          i = bound.end
        } while (this.text(i) === '&')
      }
      if (this.text(i) !== ',') break
      i++
    }
    return { list, end: this.text(i) === '>' ? i + 1 : i }
  }

  private skipAnnotations(i: number): number {
    while (this.text(i) === '@' && this.text(i + 1) !== 'interface' && this.isName(i + 1)) {
      i += 2
      while (this.text(i) === '.' && this.isName(i + 1)) i += 2
      if (this.text(i) === '(') i = this.after(i)
    }
    return i
  }

  private modifiers(i: number): { set: Set<string>; end: number } {
    const set = new Set<string>()
    for (;;) {
      const next = this.skipAnnotations(i)
      if (MODIFIERS.has(this.text(next)) && this.text(next + 1) !== '->' && this.text(next + 1) !== ':') {
        set.add(this.text(next))
        i = next + 1
      } else if (this.text(next) === 'non' && this.text(next + 1) === '-') i = next + 3
      else return { set, end: next }
    }
  }

  // Declarations

  private readFile() {
    let i = 0
    while (i < this.tokens.length) {
      if (this.text(i) === 'import' || this.text(i) === 'package') {
        const isImport = this.text(i) === 'import'
        let name = ''
        for (i++; i < this.tokens.length && (this.isName(i) || ['.', '*', 'static'].includes(this.text(i))); i++) name += this.text(i) === 'static' ? 'static ' : this.text(i)
        if (isImport) this.imports.push(name)
        continue
      }
      i = this.classAt(this.modifiers(i).end) ?? i + 1
    }
  }

  /** Reads a class, interface, enum or record whose keyword is at `i`; returns where it ends. */
  private classAt(i: number): number | null {
    if (this.text(i) === '@' && this.text(i + 1) === 'interface') i++
    const keyword = this.text(i)
    const isRecord = keyword === 'record' && this.isName(i + 1) && ['(', '<'].includes(this.text(i + 2))
    if (!isRecord && !['class', 'interface', 'enum'].includes(keyword)) return null
    if (!this.isName(i + 1)) return null
    const found: SourceClass = { name: this.text(i + 1), kind: keyword as SourceClass['kind'], typeParameters: [], supers: [], members: [], from: i, to: this.tokens.length }
    const parameters = this.typeParameters(i + 2)
    found.typeParameters = parameters.list
    let at = parameters.end
    const components: { name: string; ref: TypeRef }[] = []
    if (isRecord && this.text(at) === '(') {
      components.push(...this.parameterList(at).map(({ name, ref }) => ({ name, ref })))
      at = this.after(at)
    }
    while (['extends', 'implements', 'permits'].includes(this.text(at))) {
      const permits = this.text(at) === 'permits'
      do {
        const type = this.typeAt(at + 1)
        if (!type) {
          at++
          break
        }
        if (!permits) found.supers.push(type.ref)
        at = type.end
      } while (this.text(at) === ',')
    }
    const plain = { isStatic: false, isAbstract: false, varargs: false, typeParameters: [], parameters: [] }
    for (const c of components) found.members.push({ ...plain, kind: 'field', name: c.name, type: c.ref }, { ...plain, kind: 'method', name: c.name, type: c.ref })
    if (isRecord) found.members.push({ ...plain, kind: 'constructor', name: found.name, parameters: components.map((c) => c.ref), type: { kind: 'primitive', name: 'void' } })
    if (this.text(at) !== '{') return at
    this.classBody(found, at)
    return found.to + 1
  }

  private classBody(found: SourceClass, open: number) {
    found.to = this.partner[open]!
    this.classes.push(found)
    let i = open + 1
    if (found.kind === 'enum') i = this.enumConstants(found, i)
    while (i < found.to) i = Math.max(i + 1, this.memberAt(found, i))
  }

  private enumConstants(found: SourceClass, i: number): number {
    for (;;) {
      i = this.skipAnnotations(i)
      if (!this.isName(i)) break
      found.members.push({
        kind: 'enumMember', name: this.text(i), isStatic: true, isAbstract: false, varargs: false, typeParameters: [], parameters: [],
        type: { kind: 'named', name: found.name, args: [], diamond: false },
      })
      i++
      if (this.text(i) === '(') {
        this.code(i + 1, this.partner[i]!)
        i = this.after(i)
      }
      if (this.text(i) === '{') {
        this.classBody({ name: '', kind: 'anonymous', typeParameters: [], supers: [{ kind: 'named', name: found.name, args: [], diamond: false }], members: [], from: i, to: i }, i)
        i = this.after(i)
      }
      if (this.text(i) !== ',') break
      i++
    }
    return this.text(i) === ';' ? i + 1 : i
  }

  private memberAt(owner: SourceClass, start: number): number {
    const { set, end } = this.modifiers(start)
    let i = end
    if (this.text(i) === ';') return i + 1
    if (this.text(i) === '{') {
      this.code(i + 1, this.partner[i]!)
      return this.after(i)
    }
    const nested = this.classAt(i)
    if (nested !== null) return nested
    const parameters = this.typeParameters(i)
    i = parameters.end
    const isInterface = owner.kind === 'interface'
    const base = { isStatic: set.has('static'), typeParameters: parameters.list }
    const compact = owner.kind === 'record' && this.text(i) === owner.name && this.text(i + 1) === '{'
    if (this.text(i) === owner.name && (this.text(i + 1) === '(' || compact))
      return this.methodAt({ ...base, kind: 'constructor', name: owner.name, isAbstract: false, varargs: false, parameters: [], type: { kind: 'primitive', name: 'void' } }, compact ? null : owner, start, i + 1)
    const type = this.typeAt(i)
    if (!type || !this.isName(type.end)) return i
    i = type.end
    const name = this.text(i)
    if (this.text(i + 1) === '(') {
      const isAbstract = set.has('abstract') || (isInterface && !set.has('default') && !set.has('static') && !set.has('private'))
      return this.methodAt({ ...base, kind: 'method', name, isAbstract, varargs: false, parameters: [], type: type.ref }, owner, start, i + 1)
    }
    // Fields: `int a = 1, b[];`
    for (;;) {
      const field = this.text(i++)
      let ref = type.ref
      for (; this.text(i) === '[' && this.text(i + 1) === ']'; i += 2) ref = { kind: 'array', of: ref }
      owner.members.push({ ...base, isStatic: base.isStatic || isInterface, kind: 'field', name: field, isAbstract: false, varargs: false, parameters: [], type: ref })
      if (this.text(i) === '=') {
        const stop = this.declaratorEnd(i + 1, owner.to)
        this.code(i + 1, stop)
        i = stop
      }
      if (this.text(i) !== ',' || !this.isName(i + 1)) break
      i++
    }
    return this.text(i) === ';' ? i + 1 : i
  }

  private methodAt(member: SourceMember, owner: SourceClass | null, from: number, open: number): number {
    let i = open
    const parameters = this.text(open) === '(' ? this.parameterList(open) : []
    if (this.text(open) === '(') i = this.after(open)
    member.parameters = parameters.map((p) => p.ref)
    member.varargs = parameters.at(-1)?.varargs ?? false
    owner?.members.push(member)
    if (this.text(i) === 'throws') while (i < this.tokens.length && !['{', ';', '}'].includes(this.text(i))) i++
    if (this.text(i) !== '{') {
      this.methods.push({ member, from, to: i, body: null })
      return this.text(i) === ';' ? i + 1 : i
    }
    const to = this.partner[i]!
    this.methods.push({ member, from, to, body: i })
    for (const p of parameters) this.variables.push({ name: p.name, from: i, to, type: { from: 'declaration', ref: p.ref } })
    this.code(i + 1, to)
    return to + 1
  }

  private parameterList(open: number): { name: string; ref: TypeRef; varargs: boolean }[] {
    const found: { name: string; ref: TypeRef; varargs: boolean }[] = []
    const to = this.partner[open]!
    let i = open + 1
    while (i < to) {
      const type = this.typeAt(this.modifiers(i).end)
      if (!type) break
      let { ref, end } = type
      const varargs = this.text(end) === '...'
      if (varargs) {
        ref = { kind: 'array', of: ref }
        end++
      }
      if (!this.isName(end)) break
      const name = this.text(end++)
      for (; this.text(end) === '[' && this.text(end + 1) === ']'; end += 2) ref = { kind: 'array', of: ref }
      found.push({ name, ref, varargs })
      if (this.text(end) !== ',') break
      i = end + 1
    }
    return found
  }

  /** The `,` or `;` that ends a declarator's initialiser. A comma counts only when another name follows it. */
  private declaratorEnd(i: number, to: number): number {
    for (; i < to; i++) {
      const text = this.text(i)
      if (text === ';' || text === '}' || text === ')') return i
      if (text === ',' && this.isName(i + 1) && ['=', ',', ';', '['].includes(this.text(i + 2))) return i
      if ('([{'.includes(text) && this.tokens[i]!.kind === 'symbol') i = this.partner[i]!
    }
    return to
  }

  /** Where a statement starting at `i` ends, for the variables its header declared. */
  private statementEnd(i: number): number {
    if (this.text(i) === '{') return this.partner[i]!
    for (; i < this.tokens.length; i++) {
      const text = this.text(i)
      if (text === ';' || text === '}') return i
      if (text === '{') return this.partner[i]!
      if (text === '(' || text === '[') i = this.partner[i]!
    }
    return i
  }

  /** Walks statements and expressions, noting the variables and classes they declare. */
  private code(from: number, to: number) {
    /** Where names declared directly in the block or header around token `i` stop being visible. */
    const scopeEnd = (i: number) => {
      const open = this.enclosing[i] ?? -1
      if (open < 0) return to
      if (this.text(open) === '(') return this.statementEnd(this.after(open))
      return Math.min(this.partner[open] ?? to, to)
    }
    for (let i = from; i < to; i++) {
      const token = this.tokens[i]
      if (!token) return
      const previous = i === from ? '{' : this.text(i - 1)
      if (token.text === 'new') {
        this.noteAnonymousClass(i)
        continue
      }
      const supertype = token.text === '{' ? this.anonymous.get(i) : undefined
      if (supertype) {
        this.classBody({ name: '', kind: 'anonymous', typeParameters: [], supers: [supertype], members: [], from: i, to: i }, i)
        i = this.partner[i]!
        continue
      }
      if (token.text === '->') {
        this.lambda(i)
        continue
      }
      if (token.text === 'instanceof' || token.text === 'case') {
        const type = this.typeAt(this.modifiers(i + 1).end)
        const follows = type && (token.text === 'instanceof' || ['->', ':', 'when'].includes(this.text(type.end + 1)))
        if (type && follows && this.isName(type.end)) {
          const open = this.blockAround(i)
          this.variables.push({ name: this.text(type.end), from: type.end, to: Math.min(open < 0 ? to : this.partner[open]!, to), type: { from: 'declaration', ref: type.ref } })
        }
        continue
      }
      const header = previous === '(' && ['for', 'try', 'catch'].includes(this.text(i - 2))
      const starts = header || ['{', '}', ';', ')', '->', ':', 'else', 'do'].includes(previous)
      if (!starts) continue
      const { end } = this.modifiers(i)
      const nested = this.classAt(end)
      if (nested !== null) {
        i = nested - 1
        continue
      }
      const type = this.typeAt(end)
      if (!type) continue
      let at = type.end
      let ref = type.ref
      while (header && this.text(at) === '|') {
        // `catch (A | B e)`: e has what every exception has.
        ref = { kind: 'named', name: 'Exception', args: [], diamond: false }
        at = this.typeAt(at + 1)?.end ?? at + 1
      }
      if (!this.isName(at) || !['=', ';', ',', ':', ')', '['].includes(this.text(at + 1))) continue
      this.declarators(ref, at, scopeEnd(i), to)
      // Carry on from the name, so initialisers are walked for lambdas and classes too.
      i = at
    }
  }

  private blockAround(i: number): number {
    let open = this.enclosing[i] ?? -1
    while (open >= 0 && this.text(open) !== '{') open = this.enclosing[open] ?? -1
    return open
  }

  private declarators(ref: TypeRef, at: number, visibleTo: number, to: number) {
    const inferred = ref.kind === 'named' && ref.name === 'var'
    for (;;) {
      const name = this.text(at)
      const from = at++
      let own = ref
      for (; this.text(at) === '[' && this.text(at + 1) === ']'; at += 2) own = { kind: 'array', of: own }
      const type: Variable['type'] | null = !inferred ? { from: 'declaration', ref: own }
        : this.text(at) === '=' ? { from: 'initializer', at: at + 1 }
        : this.text(at) === ':' ? { from: 'elements', at: at + 1 }
        : null
      if (type) this.variables.push({ name, from, to: visibleTo, type })
      if (this.text(at) === '=') at = this.declaratorEnd(at + 1, to)
      if (this.text(at) !== ',' || !this.isName(at + 1)) return
      at++
    }
  }

  private noteAnonymousClass(i: number) {
    const type = this.typeAt(i + 1)
    if (!type || this.text(type.end) !== '(') return
    const body = this.after(type.end)
    if (this.text(body) === '{') this.anonymous.set(body, type.ref)
  }

  /** Where a lambda's body ends, given the token after its arrow. */
  private lambdaEnd(body: number): number {
    if (this.text(body) === '{') return this.partner[body]!
    const open = this.enclosing[body] ?? -1
    const limit = open < 0 ? this.tokens.length : this.partner[open]!
    for (let i = body; i < limit; i++) {
      if (['(', '[', '{'].includes(this.text(i))) i = this.partner[i]!
      else if (this.text(i) === ',' || this.text(i) === ';') return i
    }
    return limit
  }

  private lambda(arrow: number) {
    const shape = this.lambdaParameters(arrow)
    if (!shape) return
    const to = this.lambdaEnd(arrow + 1)
    shape.parameters.forEach(({ name, ref }, index) => {
      this.variables.push({ name, from: arrow, to, type: ref ? { from: 'declaration', ref } : { from: 'lambda', at: shape.start, index } })
    })
  }

  lambdaStart(arrow: number): number | null {
    return this.lambdaParameters(arrow)?.start ?? null
  }

  private lambdaParameters(arrow: number): { start: number; parameters: { name: string; ref: TypeRef | null }[] } | null {
    if (this.isName(arrow - 1)) {
      // `case RED ->` isn't a lambda.
      if (['case', ',', 'default'].includes(this.text(arrow - 2)) && this.isCaseLabel(arrow - 2)) return null
      // Nor is `case Circle c ->`, or its guard's last name.
      if (this.isName(arrow - 2) || ['.', '>', ']'].includes(this.text(arrow - 2))) return null
      return { start: arrow - 1, parameters: [{ name: this.text(arrow - 1), ref: null }] }
    }
    if (this.text(arrow - 1) !== ')') return null
    const open = this.partner[arrow - 1] ?? -1
    if (open < 0 || this.isName(open - 1)) return null
    const typed = this.parameterList(open)
    if (typed.length) return { start: open, parameters: typed.map((p) => ({ name: p.name, ref: p.ref.kind === 'named' && p.ref.name === 'var' ? null : p.ref })) }
    const parameters: { name: string; ref: null }[] = []
    for (let i = open + 1; i < arrow - 1; i++) if (this.isName(i)) parameters.push({ name: this.text(i), ref: null })
    return { start: open, parameters }
  }

  private isCaseLabel(i: number): boolean {
    while (i >= 0 && (this.text(i) === ',' || this.tokens[i]!.kind !== 'symbol' || this.text(i) === '.')) {
      if (this.text(i) === 'case' || this.text(i) === 'default') return true
      i--
    }
    return false
  }

  // Expressions

  /** Where the expression that ends just before token `end` starts, e.g. `a.b(c)` before a dot. */
  receiverStart(end: number): number | null {
    let i = end - 1
    for (;;) {
      while (this.text(i) === ']') i = (this.partner[i] ?? -1) - 1
      const token = this.tokens[i]
      if (!token) return null
      if (token.text === ')') {
        const open = this.partner[i] ?? -1
        if (open < 0) return null
        const before = this.text(open - 1)
        if (before === '>') return this.constructedAt(open)
        if (this.isName(open - 1) || before === 'this' || before === 'super') i = open - 1
        else return open
      } else if (token.kind === 'symbol') return null
      else if (token.kind === 'word' && !this.isName(i) && !['this', 'super', 'true', 'false', 'null'].includes(token.text) && !PRIMITIVES.includes(token.text)) return null
      if (this.text(i - 1) === 'new') return i - 1
      if (this.text(i - 1) !== '.') return i
      i -= 2
    }
  }

  /** The `new` of `new Name<…>(` whose `(` is at `open`. */
  private constructedAt(open: number): number | null {
    for (let i = open - 2; i >= 0 && open - i < 60; i--) if (this.text(i) === 'new') return this.typeAt(i + 1)?.end === open ? i : null
    return null
  }

  /** The call whose arguments start after the `(` at `open`, if it is one. */
  callAt(open: number): Expression | null {
    if (this.text(open) !== '(') return null
    let start: number | null = null
    if (this.text(open - 1) === '>' || (this.isName(open - 1) && this.text(open - 2) === 'new')) start = this.constructedAt(open)
    else if (this.isName(open - 1)) {
      start = open - 1
      if (this.text(open - 2) === '.') {
        const dotted = this.receiverStart(open - 2)
        if (dotted === null) return null
        start = dotted
      }
    }
    if (start === null) return null
    // Read the chain again, stopping at this call.
    let call: Expression | null = null
    this.chain(start, (e) => {
      if ((e.kind === 'call' || e.kind === 'new') && this.partner[open] !== undefined && e.end === this.after(open)) call = e
      return call !== null
    })
    return call
  }

  expressionAt(i: number): Expression {
    const lambda = this.lambdaAt(i)
    if (lambda) return lambda
    let left = this.binary(i, 0)
    if (this.text(left.end) === '?') {
      const then = this.expressionAt(left.end + 1)
      if (this.text(then.end) === ':') {
        const otherwise = this.expressionAt(then.end + 1)
        left = { kind: 'conditional', then, otherwise, start: i, end: otherwise.end }
      }
    }
    return left
  }

  private lambdaAt(i: number): Expression | null {
    const arrow = this.isName(i) ? i + 1 : this.text(i) === '(' ? this.after(i) : -1
    if (arrow < 0 || this.text(arrow) !== '->') return null
    const parameters = this.lambdaParameters(arrow)?.parameters.length ?? 0
    const bodyStart = arrow + 1
    const body = this.text(bodyStart) === '{' ? null : this.expressionAt(bodyStart)
    return { kind: 'lambda', parameters, body, bodyStart, start: i, end: body?.end ?? this.after(bodyStart) }
  }

  private static readonly PRECEDENCE: Record<string, number> = {
    '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, instanceof: 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10,
  }

  private binary(i: number, above: number): Expression {
    let left = this.unary(i)
    for (;;) {
      let operator = this.text(left.end)
      let width = 1
      if (operator === '>' && this.text(left.end + 1) === '>') {
        operator = '>>'
        width = this.text(left.end + 2) === '>' ? 3 : 2
      }
      const precedence = JavaSource.PRECEDENCE[operator]
      if (!precedence || precedence <= above || this.tokens[left.end]?.kind === 'string') return left
      if (operator === 'instanceof') {
        const type = this.typeAt(left.end + 1)
        const end = type ? type.end + (this.isName(type.end) ? 1 : 0) : left.end + 1
        left = { kind: 'literal', type: 'boolean', start: i, end }
        continue
      }
      const right = this.binary(left.end + width, precedence)
      left = { kind: 'binary', operator, left, right, start: i, end: right.end }
    }
  }

  private unary(i: number): Expression {
    const text = this.text(i)
    if (this.tokens[i]?.kind === 'symbol' && ['!', '-', '+', '~', '++', '--'].includes(text)) {
      const operand = this.unary(i + 1)
      return { kind: 'unary', operator: text, operand, start: i, end: operand.end }
    }
    if (text === '(') {
      const type = this.typeAt(i + 1)
      if (type && type.end === this.partner[i]) {
        const next = this.tokens[type.end + 1]
        const operand = next && (next.kind !== 'symbol' ? !RESERVED.has(next.text) || ['this', 'super', 'new', 'true', 'false', 'null'].includes(next.text) : ['(', '!', '~'].includes(next.text) || (type.ref.kind === 'primitive' && ['-', '+'].includes(next.text)))
        if (operand) return { kind: 'cast', type: type.ref, start: i, end: (this.lambdaAt(type.end + 1) ?? this.unary(type.end + 1)).end }
      }
    }
    return this.chain(i, () => false)
  }

  private args(open: number): Expression[] {
    const found: Expression[] = []
    const to = this.partner[open]!
    for (let i = open + 1; i < to; ) {
      const argument = this.expressionAt(i)
      found.push(argument)
      // Carry on after the next comma at this level, whatever the argument was.
      for (i = Math.max(argument.end, i); i < to && this.text(i) !== ','; i++) if (['(', '[', '{'].includes(this.text(i))) i = this.partner[i]!
      i++
    }
    return found
  }

  /** A primary expression and what follows it: calls, members, indexes. `stop` ends it early. */
  chain(start: number, stop: (e: Expression) => boolean): Expression {
    let left = this.primary(start)
    while (left.kind !== 'unknown' && !stop(left)) {
      const i = left.end
      const text = this.text(i)
      if (text === '.' && (this.isName(i + 1) || ['this', 'super'].includes(this.text(i + 1)))) {
        const name = this.text(i + 1)
        left = this.text(i + 2) === '('
          ? { kind: 'call', target: left, name, args: this.args(i + 2), start, end: this.after(i + 2) }
          : { kind: 'member', target: left, name, start, end: i + 2 }
      } else if (text === '[') {
        left = this.text(i + 1) === ']' ? { kind: 'unknown', start, end: i + 2 } : { kind: 'index', target: left, start, end: this.after(i) }
      } else if (text === '::') left = { kind: 'methodReference', target: left, type: null, name: this.text(i + 1), start, end: i + 2 }
      else if (text === '++' || text === '--') left = { kind: 'unary', operator: text, operand: left, start, end: i + 1 }
      else break
    }
    return left
  }

  private primary(i: number): Expression {
    const token = this.tokens[i]
    const at = { start: i, end: i + 1 }
    if (!token) return { kind: 'unknown', start: i, end: i }
    if (token.kind === 'string') return { kind: 'literal', type: 'string', ...at }
    if (token.kind === 'char') return { kind: 'literal', type: 'char', ...at }
    if (token.kind === 'number') {
      const hex = /^0[xXbB]/.test(token.text)
      const type = /[lL]$/.test(token.text) ? 'long' : hex ? 'int' : /[fF]$/.test(token.text) ? 'float' : /[.eEdD]/.test(token.text) ? 'double' : 'int'
      return { kind: 'literal', type, ...at }
    }
    if (token.text === 'true' || token.text === 'false') return { kind: 'literal', type: 'boolean', ...at }
    if (token.text === 'null') return { kind: 'literal', type: 'null', ...at }
    if (token.text === '(') {
      const inner = this.expressionAt(i + 1)
      return { ...inner, start: i, end: this.after(i) }
    }
    if (token.text === 'new') return this.creation(i)
    // `int[]::new`, `List<String>::size`
    const type = this.typeAt(i)
    if (type && this.text(type.end) === '::' && type.ref.kind !== 'primitive' && type.end > i + 1 && this.text(type.end - 1) !== token.text)
      return { kind: 'methodReference', target: null, type: type.ref, name: this.text(type.end + 1), start: i, end: type.end + 2 }
    if (this.isName(i) || token.text === 'this' || token.text === 'super') {
      if (this.text(i + 1) === '(') return { kind: 'call', target: null, name: token.text, args: this.args(i + 1), start: i, end: this.after(i + 1) }
      return { kind: 'name', name: token.text, ...at }
    }
    return { kind: 'unknown', ...at }
  }

  private creation(i: number): Expression {
    const type = this.typeAt(i + 1)
    if (!type) return { kind: 'unknown', start: i, end: i + 1 }
    let j = type.end
    if (this.text(j) === '(') {
      const args = this.args(j)
      j = this.after(j)
      if (this.text(j) === '{') j = this.after(j)
      return { kind: 'new', type: type.ref, args, start: i, end: j }
    }
    if (this.text(j) === '{' && type.ref.kind === 'array') return { kind: 'newArray', type: type.ref, start: i, end: this.after(j) }
    let ref = type.ref
    for (; this.text(j) === '['; j = this.after(j)) ref = { kind: 'array', of: ref }
    return ref === type.ref ? { kind: 'unknown', start: i, end: j } : { kind: 'newArray', type: ref, start: i, end: j }
  }
}
