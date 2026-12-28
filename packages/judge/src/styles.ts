/**
 * Function styles: the shapes a learner can write the entry point in, and
 * conversions between them. Browser-safe (no Node APIs).
 *
 *   JavaScript/TypeScript  `export function f(…) {…}`  ↔  `export const f = (…) => {…}`
 *   C#                     `public T F(…) {…}`          ↔  `public T F(…) => …;` (expression-bodied)
 *
 * Both shapes need no harness change: the JS runner reads the module's export
 * by name, and the C# harness calls `new Solution().F(…)`, which is the same
 * call for a block-bodied and an expression-bodied method.
 *
 * A conversion is offered only where it keeps the code's meaning. Anything
 * else returns null, and the caller asks before replacing the code.
 */
import type { Language } from './challenge.ts'
import { CS_TODO, TODO, pascal, supportsStyle, type FunctionStyle } from './starters.ts'

// ---------------------------------------------------------------------------
// Scanning: a copy of the source with comments and string contents blanked,
// so brackets and keywords can be matched without a full parser.

interface Scan {
  /** Same length as the source; comments and literal contents are spaces (newlines kept). */
  code: string
  comments: [number, number][]
}

function scan(source: string, language: Language): Scan {
  const out = source.split('')
  const comments: [number, number][] = []
  const blank = (from: number, to: number) => {
    for (let k = from; k < to; k++) if (out[k] !== '\n') out[k] = ' '
  }
  const cs = language === 'csharp'
  /** Template literals in JS: each entry is the brace depth at which a `${` returns to the template. */
  const templates: number[] = []
  let depth = 0
  let i = 0
  const n = source.length

  const skipQuoted = (start: number, quote: string, escapes: boolean, doubled: boolean): number => {
    let k = start
    while (k < n) {
      const c = source[k]!
      if (escapes && c === '\\') k += 2
      else if (c === quote && doubled && source[k + 1] === quote) k += 2
      else if (c === quote) return k + 1
      else if (c === '\n' && !doubled) return k // unterminated: stop at the line end
      else k++
    }
    return n
  }

  /** In a template literal from `k`; returns the index after the closing backtick or after `${`. */
  const inTemplate = (k: number): number => {
    while (k < n) {
      const c = source[k]!
      if (c === '\\') k += 2
      else if (c === '`') return k + 1
      else if (c === '$' && source[k + 1] === '{') {
        templates.push(depth)
        depth++
        return k + 2
      } else k++
    }
    return n
  }

  while (i < n) {
    const c = source[i]!
    const next = source[i + 1]
    if (c === '/' && next === '/') {
      const end = source.indexOf('\n', i)
      const stop = end === -1 ? n : end
      comments.push([i, stop])
      blank(i, stop)
      i = stop
    } else if (c === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2)
      const stop = end === -1 ? n : end + 2
      comments.push([i, stop])
      blank(i, stop)
      i = stop
    } else if (cs && c === '"' && source.startsWith('"""', i)) {
      let run = 0
      while (source[i + run] === '"') run++
      const end = source.indexOf('"'.repeat(run), i + run)
      const stop = end === -1 ? n : end + run
      blank(i + run, stop - run)
      i = stop
    } else if (cs && (c === '@' || c === '$') && /^(?:\$+@?|@\$*)"/.test(source.slice(i, i + 4))) {
      const verbatim = /^\$*@/.test(source.slice(i, i + 3))
      const open = source.indexOf('"', i)
      const stop = skipQuoted(open + 1, '"', !verbatim, verbatim)
      blank(open + 1, stop - 1)
      i = stop
    } else if (c === '"' || c === "'") {
      const stop = skipQuoted(i + 1, c, true, false)
      blank(i + 1, stop - 1)
      i = stop
    } else if (!cs && c === '`') {
      const stop = inTemplate(i + 1)
      blank(i + 1, stop - (source[stop - 1] === '`' ? 1 : 2))
      i = stop
    } else {
      if (c === '{') depth++
      else if (c === '}') {
        depth--
        if (templates.length && templates[templates.length - 1] === depth) {
          templates.pop()
          const stop = inTemplate(i + 1)
          blank(i + 1, stop - (source[stop - 1] === '`' ? 1 : 2))
          i = stop
          continue
        }
      }
      i++
    }
  }
  return { code: out.join(''), comments }
}

const OPEN: Record<string, string> = { '(': ')', '[': ']', '{': '}' }

/** Index just after the bracket that closes the one at `start`, or -1. */
function closing(code: string, start: number): number {
  const stack: string[] = []
  for (let k = start; k < code.length; k++) {
    const c = code[k]!
    if (c in OPEN) stack.push(OPEN[c]!)
    else if (c === ')' || c === ']' || c === '}') {
      if (stack.pop() !== c) return -1
      if (stack.length === 0) return k + 1
    }
  }
  return -1
}

/** Index of the first `=>` outside any brackets, or -1: a function's own arrow, not one in its return type. */
function outerArrow(code: string, from: number): number {
  for (let k = from; k < code.length; k++) {
    if (code.startsWith('=>', k)) return k
    if (code[k]! in OPEN) {
      const end = closing(code, k)
      if (end === -1) return -1
      k = end - 1
    }
  }
  return -1
}

const skipSpace = (code: string, k: number) => {
  while (k < code.length && /\s/.test(code[k]!)) k++
  return k
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// ---------------------------------------------------------------------------
// JavaScript and TypeScript

interface JsShape {
  style: FunctionStyle
  /** Start of `export`. */
  start: number
  /** Type parameters including angle brackets, or ''. */
  generics: string
  /** Parameter list including parentheses. */
  params: string
  /** Return type annotation with the space before it, or ''. */
  returns: string
  /** Index of the body's `{` and just after its `}`. */
  bodyStart: number
  bodyEnd: number
}

function findJs(source: string, scanned: Scan, name: string): JsShape | null {
  const { code } = scanned
  const id = escape(name)
  const found: JsShape[] = []

  // Header up to the parameter list: `export function name<T>(` or `export const name = <T>(`.
  const heads = [
    { style: 'standard' as const, re: new RegExp(`\\bexport\\s+function\\s+${id}\\s*(<[^<>(){}]*>)?\\s*\\(`, 'g') },
    { style: 'arrow' as const, re: new RegExp(`\\bexport\\s+const\\s+${id}\\s*=\\s*(<[^<>(){}]*>)?\\s*\\(`, 'g') },
  ]
  for (const { style, re } of heads) {
    for (const m of code.matchAll(re)) {
      const open = m.index + m[0].length - 1
      const close = closing(code, open)
      if (close === -1) return null
      let k = skipSpace(code, close)
      let returns = ''
      if (code[k] === ':') {
        // A return type runs to the `{` (or `=>`) outside any brackets. The signature types never contain braces.
        const stop = style === 'arrow' ? outerArrow(code, k) : code.indexOf('{', k)
        if (stop === -1) return null
        returns = source.slice(close, stop).trimEnd()
        k = stop
      }
      if (style === 'arrow') {
        if (!code.startsWith('=>', k)) return null
        k = skipSpace(code, k + 2)
      }
      if (code[k] !== '{') return null // an expression body, or not a function at all
      const bodyEnd = closing(code, k)
      if (bodyEnd === -1) return null
      found.push({
        style,
        start: m.index,
        generics: m[1] ?? '',
        params: source.slice(open, close),
        returns,
        bodyStart: k,
        bodyEnd,
      })
    }
  }
  // Exactly one definition, or we can't be sure which one runs.
  return found.length === 1 ? found[0]! : null
}

/** `this` and `arguments` mean different things in an arrow function. */
const bindsDiffer = (code: string) => /(?<![\w$.])(?:this|arguments)(?![\w$])/.test(code)

function convertJs(source: string, language: Language, name: string, to: FunctionStyle): string | null {
  const scanned = scan(source, language)
  const shape = findJs(source, scanned, name)
  if (!shape) return null
  if (shape.style === to) return source
  if (bindsDiffer(scanned.code.slice(shape.bodyStart, shape.bodyEnd))) return null
  const body = source.slice(shape.bodyStart, shape.bodyEnd)
  const params = shape.params
  const head =
    to === 'arrow'
      ? `export const ${name} = ${shape.generics}${params}${shape.returns} => `
      : `export function ${name}${shape.generics}${params}${shape.returns} `
  return source.slice(0, shape.start) + head + body + source.slice(shape.bodyEnd)
}

// ---------------------------------------------------------------------------
// C#

interface CsShape {
  style: FunctionStyle
  /** Where the method's name starts: its line sets the indentation, even when the parameters wrap. */
  nameStart: number
  /** Just after the parameter list's `)`. */
  headerEnd: number
  /** Start of `{` or `=>`. */
  bodyStart: number
  /** Just after `}` or the expression's `;`. */
  bodyEnd: number
}

function findCs(scanned: Scan, name: string): CsShape | null {
  const { code } = scanned
  const found: CsShape[] = []
  // A declaration is `Name(…)` or `Name<T>(…)` followed by a body; a call never is.
  const re = new RegExp(`(?<![\\w.])${escape(name)}\\s*(?:<[^<>(){};]*>)?\\s*\\(`, 'g')
  for (const m of code.matchAll(re)) {
    const close = closing(code, m.index + m[0].length - 1)
    if (close === -1) continue
    let k = skipSpace(code, close)
    // Generic constraints sit between the parameters and the body.
    while (code.startsWith('where', k) && /\W/.test(code[k + 5] ?? '')) {
      const stop = code.slice(k).search(/\{|=>/)
      if (stop === -1) break
      k += stop
    }
    if (code[k] === '{') {
      const end = closing(code, k)
      if (end !== -1) found.push({ style: 'standard', nameStart: m.index, headerEnd: close, bodyStart: k, bodyEnd: end })
    } else if (code.startsWith('=>', k)) {
      const end = expressionEnd(code, k + 2)
      if (end !== -1) found.push({ style: 'arrow', nameStart: m.index, headerEnd: close, bodyStart: k, bodyEnd: end })
    }
  }
  return found.length === 1 ? found[0]! : null
}

/** Index just after the `;` that ends the expression starting at `from`, outside any brackets. */
function expressionEnd(code: string, from: number): number {
  for (let k = from; k < code.length; k++) {
    const c = code[k]!
    if (c === ';') return k + 1
    if (c in OPEN) {
      const end = closing(code, k)
      if (end === -1) return -1
      k = end - 1
    } else if (c === ')' || c === ']' || c === '}') return -1
  }
  return -1
}

const inside = (ranges: [number, number][], from: number, to: number) => ranges.filter(([a, b]) => a >= from && b <= to)

function convertCs(source: string, name: string, to: FunctionStyle): string | null {
  const scanned = scan(source, 'csharp')
  const shape = findCs(scanned, pascal(name))
  if (!shape) return null
  if (shape.style === to) return source
  const { code } = scanned
  const header = source.slice(0, shape.headerEnd).trimEnd()
  const rest = source.slice(shape.bodyEnd)
  // The indentation of the line the declaration starts on.
  const lineStart = source.lastIndexOf('\n', shape.nameStart) + 1
  const indent = /^[ \t]*/.exec(source.slice(lineStart))![0]
  const inner = indent + '    '

  if (to === 'arrow') {
    const bodyCode = code.slice(shape.bodyStart + 1, shape.bodyEnd - 1)
    const comments = inside(scanned.comments, shape.bodyStart, shape.bodyEnd)
    // Nothing written yet (only comments): the arrow starter's body.
    if (bodyCode.trim() === '') return `${header} =>\n${inner}${CS_TODO}${rest}`
    // The starter's TODO comment is the one comment that may move: to the end of the expression.
    const todoOnly = comments.length === 1 && source.slice(...comments[0]!).trimEnd() === TODO
    if (comments.length && !todoOnly) return null // a comment would be lost or misplaced
    const statement = /^\s*(return\s+|throw\s+)/.exec(bodyCode)
    if (!statement) return null
    const exprStart = shape.bodyStart + 1 + statement[0].length
    const end = expressionEnd(code, exprStart)
    if (end === -1 || code.slice(end, shape.bodyEnd - 1).trim() !== '') return null // more than one statement
    const expression = source.slice(exprStart, end - 1).trim()
    const keyword = statement[1]!.startsWith('throw') ? 'throw ' : ''
    return `${header} =>\n${inner}${keyword}${expression};${todoOnly ? ` ${TODO}` : ''}${rest}`
  }

  const expression = source.slice(shape.bodyStart + 2, shape.bodyEnd - 1).trim()
  if (inside(scanned.comments, shape.bodyStart, shape.bodyEnd).length) return null
  // A trailing TODO comment (the arrow starter's) goes back inside the block, above the statement.
  const todo = new RegExp(`^[ \\t]*${escape(TODO)}`).exec(rest)
  const after = todo ? rest.slice(todo[0].length) : rest
  // A throw with the TODO (the arrow form of an empty block) goes back to the empty block.
  if (expression === 'throw new NotImplementedException()' && todo) return `${header}\n${indent}{\n${inner}${TODO}\n${indent}}${after}`
  const statement = expression.startsWith('throw ') ? expression : `return ${expression}`
  return `${header}\n${indent}{\n${todo ? `${inner}${TODO}\n` : ''}${inner}${statement};\n${indent}}${after}`
}

// ---------------------------------------------------------------------------

/** The style the entry point is written in, or null if it can't be found unambiguously. */
export function detectStyle(source: string, language: Language, name: string): FunctionStyle | null {
  const scanned = scan(source, language)
  if (language === 'csharp') return findCs(scanned, pascal(name))?.style ?? null
  return findJs(source, scanned, name)?.style ?? null
}

/**
 * The same code with the entry point rewritten in `to` style, or null when
 * that can't be done without changing its meaning (the caller then asks
 * before replacing it with a starter).
 */
export function convertStyle(source: string, language: Language, name: string, to: FunctionStyle): string | null {
  if (!supportsStyle(language, to)) return null
  return language === 'csharp' ? convertCs(source, name, to) : convertJs(source, language, name, to)
}
