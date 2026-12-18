/**
 * `npm run challenge:new -- <id> --title "…" --signature "name(param: type, …): type"`
 *
 * Creates a challenge folder that is complete in shape but full of TODO
 * markers. The checker refuses any TODO, so a scaffold can't be merged
 * until it's been filled in.
 */
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  DIFFICULTIES,
  TRACKS,
  parseType,
  starters,
  validateMeta,
  type ChallengeMeta,
  type FunctionEntry,
  type Difficulty,
  type Track,
  type ValueType,
} from '@practice/judge'

export type ScaffoldOptions = {
  id: string
  title: string
  signature: string
  track?: string
  difficulty?: string
}

const SIGNATURE = /^([A-Za-z_][A-Za-z0-9_]*)\((.*)\)\s*:\s*(\S+)$/

export function parseSignature(signature: string): FunctionEntry {
  const match = SIGNATURE.exec(signature.trim())
  if (!match) throw new Error('Signature must look like "name(param: type, other: type): returnType".')
  const [, name, params, returns] = match
  const parameters = params!.trim()
    ? params!.split(',').map((part) => {
        const [pname, ptype] = part.split(':').map((s) => s.trim())
        if (!pname || !ptype) throw new Error(`Couldn't read parameter "${part.trim()}"; expected "name: type".`)
        if (!parseType(ptype)) throw new Error(`Unsupported type "${ptype}" for ${pname}. See docs/authoring.md#value-types.`)
        return { name: pname, type: ptype }
      })
    : []
  if (!parseType(returns!)) throw new Error(`Unsupported return type "${returns}". See docs/authoring.md#value-types.`)
  return { kind: 'function', name: name!, parameters, returns: returns! }
}

/** The simplest valid value of a type, used to give placeholder cases the right shape. */
function blank(type: ValueType): unknown {
  if (type.kind !== 'json' || type.depth > 0) return []
  return type.scalar === 'boolean' ? false : type.scalar === 'int32' ? 0 : ''
}

export function scaffoldFiles(opts: ScaffoldOptions): Record<string, string> {
  const track = (opts.track ?? 'algorithms') as Track
  const difficulty = (opts.difficulty ?? 'easy') as Difficulty
  if (!TRACKS.includes(track)) throw new Error(`--track must be one of ${TRACKS.join(', ')}`)
  if (!DIFFICULTIES.includes(difficulty)) throw new Error(`--difficulty must be one of ${DIFFICULTIES.join(', ')}`)
  const entry = parseSignature(opts.signature)
  const meta: ChallengeMeta = {
    schemaVersion: 1,
    id: opts.id,
    revision: 1,
    track,
    title: opts.title,
    summary: 'TODO: one sentence, at most 160 characters.',
    aliases: [],
    difficulty,
    topics: ['todo'],
    languages: ['csharp', 'java', 'javascript', 'python', 'typescript'],
    entry,
    comparison: { kind: 'exact' },
    provenance: { kind: 'original', licence: 'MIT' },
  }
  const { problems } = validateMeta(meta, opts.id)
  if (problems.length) throw new Error(problems.map((p) => `${p.path} ${p.message}`).join('\n'))

  const args = entry.parameters.map((p) => blank(parseType(p.type) as ValueType))
  const expected = blank(parseType(entry.returns) as ValueType)
  const cases = [
    ...[1, 2].map((n) => ({ id: `todo-example-${n}`, group: 'example', args, expected })),
    ...Array.from({ length: 8 }, (_, i) => ({ id: `todo-test-${i + 1}`, group: 'submit', args, expected })),
  ]
  const code = starters(meta)
  const todo = (text: string, marker: string) => text.replace('// Your code here', `// ${marker}`)
  return {
    'challenge.json': JSON.stringify(meta, null, 2) + '\n',
    'cases.json': JSON.stringify(cases, null, 2) + '\n',
    'problem.md': `# ${opts.title}\n\nTODO: the precise contract. Say what to return, give the bounds and the empty case, say whether inputs may be changed, and aim for a complexity. Two short worked examples.\n`,
    'hints.md': '1. TODO: a gentle nudge.\n2. TODO: name the key idea.\n3. TODO: nearly the approach.\n',
    'explanation.md': 'TODO: the approach, its time and space complexity, and the common mistakes the tests catch.\n',
    'reference/solution.cs': todo(code.csharp!, 'TODO: reference solution'),
    'reference/solution.java': todo(code.java!, 'TODO: reference solution'),
    'reference/solution.js': todo(code.javascript!, 'TODO: reference solution'),
    'reference/solution.py': code.python!.replace('# Your code here', '# TODO: reference solution'),
    'reference/solution.ts': todo(code.typescript!, 'TODO: reference solution'),
  }
}

export async function scaffold(root: string, opts: ScaffoldOptions): Promise<string> {
  const files = scaffoldFiles(opts)
  const dir = join(root, opts.track ?? 'algorithms', opts.id)
  if (existsSync(dir)) throw new Error(`${dir} already exists.`)
  for (const [name, content] of Object.entries(files)) {
    await mkdir(join(dir, name, '..'), { recursive: true })
    await writeFile(join(dir, name), content)
  }
  return dir
}
