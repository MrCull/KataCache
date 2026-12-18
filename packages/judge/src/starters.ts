import type { ChallengeMeta, Language } from './challenge.ts'
import { classStarter } from './classes.ts'
import { queryDtoColumns, queryModel } from './query.ts'
import { csType, parseType, placeholderValue, pyType, snakeCase, tsType, type ValueType } from './types.ts'


export function pascal(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

/** Add a style here and give each language that supports it a label below. */
export type FunctionStyle = 'standard' | 'arrow'

export interface StyleOption {
  style: FunctionStyle
  label: string
  /** One line for a tooltip or screen reader. */
  description: string
}

/** The styles each language offers, default first. A language with one style shows no toggle. */
export const FUNCTION_STYLES: Record<Language, readonly StyleOption[]> = {
  javascript: [
    { style: 'standard', label: 'function', description: 'A function declaration: export function name(…) { … }' },
    { style: 'arrow', label: '=> arrow', description: 'An arrow function: export const name = (…) => { … }' },
  ],
  typescript: [
    { style: 'standard', label: 'function', description: 'A function declaration: export function name(…) { … }' },
    { style: 'arrow', label: '=> arrow', description: 'An arrow function: export const name = (…) => { … }' },
  ],
  csharp: [
    { style: 'standard', label: 'method', description: 'A method with a block body: public T Name(…) { … }' },
    { style: 'arrow', label: '=> lambda', description: 'An expression-bodied method: public T Name(…) => …;' },
  ],
  sql: [{ style: 'standard', label: 'query', description: 'One SELECT statement' }],
  python: [{ style: 'standard', label: 'def', description: 'A function: def name(…):' }],
}

export function defaultStyle(language: Language): FunctionStyle {
  return FUNCTION_STYLES[language][0]!.style
}

export function supportsStyle(language: Language, style: unknown): style is FunctionStyle {
  return FUNCTION_STYLES[language].some((o) => o.style === style)
}

const t = (text: string) => parseType(text) as ValueType
export const TODO = '// Your code here'
/** The arrow body for C# code that has none yet: it compiles, but has no value to return. */
export const CS_TODO = `throw new NotImplementedException(); ${TODO}`

/** Longer C# signatures put their parameters on the next line, so the editor's default width shows them whole. No line of a starter may be longer (`challenge:check`). */
export const CS_SIGNATURE_WIDTH = 66

/** A line comment (`//`, or `--` in SQL), wrapped at the starter width. */
function wrapComment(text: string, marker = '//'): string[] {
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const last = lines.at(-1)
    if (last !== undefined && `${last} ${word}`.length <= CS_SIGNATURE_WIDTH) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(`${marker} ${word}`)
  }
  return lines
}

/**
 * SQL starter for a query lab: one SELECT that names every result column, in
 * order, with a blank value, so it runs as written and gives none of the query
 * away. It reads from the table the brief names; when choosing the table is part
 * of the exercise, it lists the tables instead and selects one blank row.
 */
function sqlStarter(entry: Extract<ChallengeMeta['entry'], { kind: 'query' }>): string {
  const { model, returns, startFrom } = entry
  const columns = queryDtoColumns(model, returns)
  const guide = wrapComment(`Columns, in order: ${columns.map((c) => c.name).join(', ')}.`, '--')
  if (startFrom === null) {
    const tables = queryModel(model).schema.tables.map((t) => t.set)
    const choices = tables.length === 1 ? tables[0]! : `${tables.slice(0, -1).join(', ')} or ${tables.at(-1)}`
    guide.push(...wrapComment(`Choose the table to start from: ${choices}.`, '--'))
  }
  const select = columns.map((c, i) => `  ${c.type === 'string' ? "''" : '0'} AS ${c.name}${i < columns.length - 1 ? ',' : ''}`)
  return `${guide.join('\n')}\nSELECT\n${select.join('\n')}${startFrom === null ? '' : `\nFROM ${startFrom}`};\n`
}

/** The comment a Python starter opens with when its signature uses a node class, which Python predefines. */
const PY_NODES = {
  ListNode: '# ListNode is predefined: ListNode(val=0, next=None)',
  TreeNode: '# TreeNode is predefined: TreeNode(val=0, left=None, right=None)',
}

/** Python starter for a function: snake_case names with type hints, returning a placeholder. */
function pyStarter(name: string, parameters: { name: string; type: string }[], returns: string): string {
  const types = [...parameters.map((p) => t(p.type)), t(returns)]
  const nodes = (['ListNode', 'TreeNode'] as const).filter((n) => types.some((ty) => ty.kind === (n === 'ListNode' ? 'list' : 'tree')))
  const header = nodes.map((n) => `${PY_NODES[n]}\n`).join('') + (nodes.length ? '\n' : '')
  const params = parameters.map((p) => `${snakeCase(p.name)}: ${pyType(t(p.type))}`)
  const line = `def ${snakeCase(name)}(${params.join(', ')}) -> ${pyType(t(returns))}:`
  // A long signature puts each parameter on its own line, as Black does, so the editor's default width shows it whole.
  const signature = line.length <= CS_SIGNATURE_WIDTH ? line : `def ${snakeCase(name)}(\n${params.map((p) => `    ${p},\n`).join('')}) -> ${pyType(t(returns))}:`
  return `${header}${signature}\n    # Your code here\n    return ${placeholderValue(t(returns), 'python')}\n`
}

/** `public T Name(params)`, with the parameters on their own line when the signature is long. */
function csSignature(head: string, params: string[]): string {
  const line = `${head}(${params.join(', ')})`
  // Room for the " =>" of the expression-bodied style, so both styles wrap alike.
  return line.length + ' =>'.length <= CS_SIGNATURE_WIDTH || params.length === 0 ? line : `${head}(\n    ${params.join(',\n    ')})`
}

/**
 * C# starter for a method: the block style returns `result` after the TODO,
 * and the expression-bodied style is `result` with the TODO after it.
 * `result` may span lines; its later lines are indented with it. With `throws`,
 * `result` is a throw: the block style throws it rather than returning it.
 */
function csStarter(usings: string, signature: string, result: string, style: FunctionStyle, opts: { throws?: boolean } = {}): string {
  const body = result.replaceAll('\n', '\n    ')
  return style === 'arrow'
    ? `${usings}\n\n${signature} =>\n    ${body}; ${TODO}\n`
    : `${usings}\n\n${signature}\n{\n    ${TODO}\n    ${opts.throws ? '' : 'return '}${body};\n}\n`
}

/**
 * Starter code for one language in one style, generated from the signature.
 * Every starter compiles and runs as written, returning a placeholder, so the
 * first run shows which tests fail rather than a compile error.
 */
export function starterFor(meta: ChallengeMeta, language: Language, style: FunctionStyle = defaultStyle(language)): string {
  if (language === 'sql') {
    if (meta.entry.kind !== 'query') throw new Error('SQL is only for query labs')
    return sqlStarter(meta.entry)
  }
  if (meta.entry.kind === 'query') {
    // Every other language gets the C# starter: a query lab offers only C# and SQL (validateMeta enforces it).
    // LINQ's IQueryable operators live in System.Linq. The placeholder is a real EF Core query
    // from the set the brief names, so the first run shows its SQL and rows. The row is an
    // object initialiser naming every field, so the learner sees how to build the result type,
    // but each field is a blank value, which gives none of the query away. When choosing the
    // set is part of the exercise, the starter names the sets instead and throws until written.
    const { name, model, returns, startFrom, returnsList } = meta.entry
    const { context, schema } = queryModel(model)
    // The context always goes on its own line, so every lab's signature wraps the same way and
    // none is clipped, and one operator and one field a line, so a Where or OrderBy goes on its own line.
    // A list lab returns a List, so its placeholder ends with ToList().
    const signature = `public ${returnsList ? 'List' : 'IQueryable'}<${returns}> ${pascal(name)}(\n    ${context} db)`
    const columns = queryDtoColumns(model, returns).map((c) => `${c.name} = ${c.type === 'string' ? '""' : '0'},`)
    const usings = returnsList ? 'using System;\nusing System.Collections.Generic;\nusing System.Linq;' : 'using System;\nusing System.Linq;'
    if (startFrom === null) {
      const sets = schema.tables.map((t) => `db.${t.set}`)
      const choices = sets.length === 1 ? sets[0]! : `${sets.slice(0, -1).join(', ')} or ${sets.at(-1)}`
      const guide = [
        ...wrapComment(`Choose the set to start from: ${choices}.`),
        `// Then build each row: .Select(row => new ${returns}`,
        '// {',
        ...columns.map((c) => `//     ${c}`),
        '// })',
      ].join('\n')
      return csStarter(usings, `${guide}\n${signature}`, 'throw new NotImplementedException()', style, { throws: true })
    }
    const query = `db.${startFrom}\n    .Select(row => new ${returns}\n    {\n${columns.map((c) => `        ${c}`).join('\n')}\n    })${returnsList ? '\n    .ToList()' : ''}`
    return csStarter(usings, signature, query, style)
  }
  // A class has no function style: it's the same starter either way.
  if (meta.entry.kind === 'class') return classStarter(meta.entry, language)
  const { name, parameters, returns } = meta.entry
  if (language === 'python') return pyStarter(name, parameters, returns)
  const result = placeholderValue(t(returns), language)
  if (language === 'csharp') {
    const signature = csSignature(`public ${csType(t(returns))} ${pascal(name)}`, parameters.map((p) => `${csType(t(p.type))} ${p.name}`))
    return csStarter('using System;', signature, result, style)
  }
  const params =
    language === 'typescript'
      ? parameters.map((p) => `${p.name}: ${tsType(t(p.type))}`).join(', ')
      : parameters.map((p) => p.name).join(', ')
  const ret = language === 'typescript' ? `: ${tsType(t(returns))}` : ''
  const jsdoc =
    language === 'javascript'
      ? [
          '/**',
          ...parameters.map((p) => ` * @param {${tsType(t(p.type))}} ${p.name}`),
          ` * @returns {${tsType(t(returns))}}`,
          ' */',
          '',
        ].join('\n')
      : ''
  const body = `{\n  ${TODO}\n  return ${result}\n}\n`
  return style === 'arrow'
    ? `${jsdoc}export const ${name} = (${params})${ret} => ${body}`
    : `${jsdoc}export function ${name}(${params})${ret} ${body}`
}

/** True when `source` is a starter for this language, in any style, untouched (or empty). */
export function isStarter(meta: ChallengeMeta, language: Language, source: string): boolean {
  const code = source.trim()
  return code === '' || FUNCTION_STYLES[language].some(({ style }) => code === starterFor(meta, language, style).trim())
}

/** Starter code in each declared language's default style, generated from the signature, so authors write none by default. */
export function starters(meta: ChallengeMeta): Partial<Record<Language, string>> {
  return Object.fromEntries(meta.languages.map((l) => [l, starterFor(meta, l)]))
}
