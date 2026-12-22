/**
 * The Java editor's list of classes and methods, read from the class library that
 * learners' code is compiled against (compile-classlib-teavm.bin, see java-runtime.ts).
 * TeaVM's library is smaller than the JDK's, so a list made any other way would
 * suggest methods that don't compile (docs/decisions/2026-12-22-java-completion.md).
 *
 * The file is gzipped entries of `u16 name length, name, u32 size, class file`.
 */
import { gunzipSync } from 'node:zlib'
import type { Plugin } from 'vite'
import type { ApiClass, ApiMember } from '../apps/web/src/editor/java/api.ts'
import { ACC } from '../apps/web/src/editor/java/api.ts'
import { javaFiles } from './java-runtime.ts'

/** What an algorithm might use. The rest (files, networking, the browser) would only add noise. */
const PACKAGES = [
  'java/lang', 'java/math', 'java/util', 'java/util/concurrent', 'java/util/concurrent/atomic',
  'java/util/function', 'java/util/regex', 'java/util/stream',
]
const ACC_SYNTHETIC = 0x1000
const KEPT_FLAGS = ACC.static | ACC.varargs | ACC.interface | ACC.abstract

/**
 * TeaVM renames a method that stands in for a JDK one by adding a 0 (`getClass0`), and
 * javac doesn't know the JDK's name for it. `log10` and `atan2` are real names.
 */
const isInternal = (name: string) => /[a-zA-Z]0$/.test(name) || name.includes('$')

export function javaApi(from: string): ApiClass[] {
  const bytes = gunzipSync(javaFiles(from).get('compile-classlib-teavm.bin')!)
  const classes: ApiClass[] = []
  for (let at = 0; at < bytes.length; ) {
    const nameEnd = at + 2 + bytes.readUInt16BE(at)
    const name = bytes.toString('utf8', at + 2, nameEnd).replace(/\.class$/, '')
    const start = nameEnd + 4
    const end = start + bytes.readUInt32BE(nameEnd)
    at = end
    if (!PACKAGES.includes(name.slice(0, name.lastIndexOf('/')))) continue
    const parsed = readClass(bytes.subarray(start, end))
    if (parsed) classes.push(parsed)
  }
  return classes
}

/** Reads a public class file (JVM specification, chapter 4), or null for one learners can't use. */
function readClass(b: Buffer): ApiClass | null {
  if (b.readUInt32BE(0) !== 0xcafebabe) throw new Error('Java class library: not a class file')
  let p = 8
  const u1 = () => b.readUInt8(p++)
  const u2 = () => ((p += 2), b.readUInt16BE(p - 2))
  const u4 = () => ((p += 4), b.readUInt32BE(p - 4))
  const pool: (string | number | undefined)[] = []
  for (let i = 1, count = u2(); i < count; i++) {
    const tag = u1()
    if (tag === 1) {
      const length = u2()
      pool[i] = b.toString('utf8', p, p + length)
      p += length
    } else if (tag === 7) pool[i] = u2()
    else if ([8, 16, 19, 20].includes(tag)) p += 2
    else if (tag === 15) p += 3
    else if ([3, 4, 9, 10, 11, 12, 17, 18].includes(tag)) p += 4
    else if (tag === 5 || tag === 6) {
      p += 8
      i++ // longs and doubles take two slots
    } else throw new Error(`Java class library: unknown constant ${tag}`)
  }
  const text = (i: number) => pool[i] as string
  const className = (i: number) => text(pool[i] as number)
  /** Skips attributes, returning the generic signature if there is one. */
  const signature = () => {
    let found: string | undefined
    for (let n = u2(); n > 0; n--) {
      const name = text(u2())
      const length = u4()
      if (name === 'Signature') found = text(b.readUInt16BE(p))
      p += length
    }
    return found
  }
  const flags = u2()
  const name = className(u2())
  const superIndex = u2()
  const supers = superIndex ? [className(superIndex)] : []
  for (let n = u2(); n > 0; n--) supers.push(className(u2()))
  const members: ApiMember[] = []
  for (let table = 0; table < 2; table++) {
    for (let n = u2(); n > 0; n--) {
      const access = u2()
      const member = text(u2())
      const descriptor = text(u2())
      const generic = signature()
      if (!(access & ACC.public) || access & ACC_SYNTHETIC || member === '<clinit>' || isInternal(member)) continue
      members.push([member, generic ?? descriptor, access & KEPT_FLAGS])
    }
  }
  const generic = signature()
  if (!(flags & ACC.public)) return null
  return [name, generic ?? supers.map((s) => `L${s};`).join(''), flags & KEPT_FLAGS, members]
}

const ID = 'virtual:java-api'

/** Serves the list to the app as a module, loaded when a Java editor opens. */
export function javaApiPlugin(runner: string): Plugin {
  return {
    name: 'java-api',
    resolveId: (id) => (id === ID ? `\0${ID}` : null),
    load: (id) => (id === `\0${ID}` ? `export default JSON.parse(${JSON.stringify(JSON.stringify(javaApi(runner)))})` : null),
  }
}
