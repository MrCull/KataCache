/**
 * Java types, and the class library's list as built by scripts/java-api.ts.
 * Types come as JVM signatures (`Ljava/util/List<TE;>;`), parsed here on first use.
 */

/** JVM access flags. */
export const ACC = { public: 0x1, static: 0x8, varargs: 0x80, interface: 0x200, abstract: 0x400 } as const

/** Name, JVM signature or descriptor, flags. */
export type ApiMember = [name: string, signature: string, flags: number]
/** `java/util/List`, its signature (or its supertypes, joined), flags, members. */
export type ApiClass = [name: string, signature: string, flags: number, members: ApiMember[]]

export type Type =
  | { kind: 'primitive'; name: string }
  | { kind: 'class'; id: string; args: Type[] }
  | { kind: 'array'; of: Type }
  /** `key` is unique to the declaration, so two methods' `T`s never mix. */
  | { kind: 'variable'; name: string; key: string }
  | { kind: 'wildcard'; bound: Type | null; lower: boolean }
  | { kind: 'unknown' }

export type TypeParameter = { name: string; key: string; bound: Type | null }

export type Member = {
  kind: 'method' | 'field' | 'enumMember' | 'constructor'
  name: string
  isStatic: boolean
  isAbstract: boolean
  varargs: boolean
  typeParameters: TypeParameter[]
  parameters: Type[]
  /** A method's return type, or a field's type. */
  type: Type
}

export type ClassInfo = {
  id: string
  /** As written in code: `List`. */
  name: string
  isInterface: boolean
  isEnum: boolean
  typeParameters: TypeParameter[]
  supers: Type[]
  members: Member[]
}

export const UNKNOWN: Type = { kind: 'unknown' }
export const primitive = (name: string): Type => ({ kind: 'primitive', name })
export const classType = (id: string, args: Type[] = []): Type => ({ kind: 'class', id, args })
export const arrayOf = (of: Type): Type => ({ kind: 'array', of })
export const OBJECT = classType('java/lang/Object')
export const STRING = classType('java/lang/String')

const PRIMITIVES: Record<string, string> = { B: 'byte', C: 'char', D: 'double', F: 'float', I: 'int', J: 'long', S: 'short', V: 'void', Z: 'boolean' }

/** Reads one signature. `scopes` holds the type parameters in force, innermost last. */
class SignatureReader {
  private at = 0
  private readonly text: string
  private readonly scopes: TypeParameter[][]
  constructor(text: string, scopes: TypeParameter[][]) {
    this.text = text
    this.scopes = scopes
  }

  get done() {
    return this.at >= this.text.length
  }

  private until(stop: RegExp): string {
    const start = this.at
    while (!this.done && !stop.test(this.text[this.at]!)) this.at++
    return this.text.slice(start, this.at)
  }

  take(char: string): boolean {
    if (this.text[this.at] !== char) return false
    this.at++
    return true
  }

  /** `<T:Ljava/lang/Object;U::Ljava/util/List<TT;>;>`, or nothing. */
  typeParameters(owner: string): TypeParameter[] {
    const found: TypeParameter[] = []
    if (!this.take('<')) return found
    this.scopes.push(found)
    while (!this.take('>')) {
      const name = this.until(/:/)
      const parameter: TypeParameter = { name, key: `${owner}:${name}`, bound: null }
      found.push(parameter)
      while (this.take(':')) {
        if (this.text[this.at] === ':') continue // no class bound, only interfaces
        const bound = this.type()
        parameter.bound ??= bound
      }
    }
    return found
  }

  type(): Type {
    const code = this.text[this.at++]!
    if (code in PRIMITIVES) return primitive(PRIMITIVES[code]!)
    if (code === '[') return arrayOf(this.type())
    if (code === '*') return { kind: 'wildcard', bound: null, lower: false }
    if (code === '+' || code === '-') return { kind: 'wildcard', bound: this.type(), lower: code === '-' }
    if (code === 'T') {
      const name = this.until(/;/)
      this.at++
      const key = this.scopes.flat().findLast((p) => p.name === name)?.key
      return key ? { kind: 'variable', name, key } : UNKNOWN
    }
    if (code !== 'L') throw new Error(`Java signature: unexpected ${code} in ${this.text}`)
    let id = this.until(/[;<.]/)
    let args = this.typeArguments()
    while (this.take('.')) {
      id += `$${this.until(/[;<.]/)}`
      args = this.typeArguments()
    }
    this.at++
    return classType(id, args)
  }

  private typeArguments(): Type[] {
    const args: Type[] = []
    if (this.take('<')) while (!this.take('>')) args.push(this.type())
    return args
  }
}

function readMember([name, signature, flags]: ApiMember, owner: string, index: number, ownerParameters: TypeParameter[]): Member {
  const reader = new SignatureReader(signature, [ownerParameters])
  const common = { name, isStatic: !!(flags & ACC.static), isAbstract: !!(flags & ACC.abstract), varargs: !!(flags & ACC.varargs) }
  const typeParameters = reader.typeParameters(`${owner}#${index}`)
  if (!reader.take('(')) return { ...common, kind: 'field', typeParameters, parameters: [], type: reader.type() }
  const parameters: Type[] = []
  while (!reader.take(')')) parameters.push(reader.type())
  return { ...common, kind: name === '<init>' ? 'constructor' : 'method', typeParameters, parameters, type: reader.type() }
}

export class JavaLibrary {
  private readonly raw = new Map<string, ApiClass>()
  private readonly read = new Map<string, ClassInfo>()

  constructor(classes: readonly ApiClass[]) {
    for (const entry of classes) this.raw.set(entry[0], entry)
  }

  get(id: string): ClassInfo | undefined {
    const known = this.read.get(id)
    const raw = this.raw.get(id)
    if (known || !raw) return known
    const [, signature, flags, members] = raw
    const reader = new SignatureReader(signature, [])
    const typeParameters = reader.typeParameters(id)
    const supers: Type[] = []
    while (!reader.done) supers.push(reader.type())
    const info: ClassInfo = {
      id,
      name: id.slice(Math.max(id.lastIndexOf('/'), id.lastIndexOf('$')) + 1),
      isInterface: !!(flags & ACC.interface),
      isEnum: supers.some((s) => s.kind === 'class' && s.id === 'java/lang/Enum'),
      typeParameters,
      supers,
      members: members.map((m, i) => readMember(m, id, i, typeParameters)),
    }
    this.read.set(id, info)
    return info
  }

  has(id: string): boolean {
    return this.raw.has(id)
  }

  /**
   * The classes a package offers by name. Nested ones (`Map.Entry`) are left out:
   * the compiler's library doesn't record them as members, so naming one is an error.
   */
  inPackage(name: string): string[] {
    return [...this.raw.keys()].filter((id) => id.slice(0, id.lastIndexOf('/')) === name && !id.includes('$'))
  }
}
