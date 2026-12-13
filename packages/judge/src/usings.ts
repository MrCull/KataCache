/**
 * C# `using` directives in learner code. Nothing is imported implicitly: the
 * learner's file starts with its own usings (the starter has `using System;`),
 * and everything after them is the body of the Solution class.
 */

/** One `using X;`, `using static X.Y;` or `using A = X.Y;` directive, optionally followed by a line comment. */
const DIRECTIVE = /^\s*using\s+(static\s+)?(?:([A-Za-z_]\w*)\s*=\s*)?([A-Za-z_]\w*(?:\s*\.\s*[A-Za-z_]\w*)*)\s*;/
const REST_OF_LINE = /^\s*(?:\/\/[^\n]*)?$/
const NAMESPACE = /^[A-Z][A-Za-z0-9]*(?:\.[A-Z][A-Za-z0-9]*)*$/

export type UsingDirective = { line: number; namespace: string; isStatic: boolean; alias: string | null; end: number }

/** The using directives at the top of a learner's file (blank and `//` comment lines may sit between them). */
export function usingDirectives(source: string): UsingDirective[] {
  const found: UsingDirective[] = []
  source.split('\n').every((text, i) => {
    if (REST_OF_LINE.test(text)) return true
    const m = DIRECTIVE.exec(text)
    if (!m || !REST_OF_LINE.test(text.slice(m[0].length))) return false
    found.push({ line: i + 1, namespace: m[3]!.replace(/\s+/g, ''), isStatic: !!m[1], alias: m[2] ?? null, end: m[0].length })
    return true
  })
  return found
}

/** Namespaces the learner has imported with a plain `using X;`. */
export function importedNamespaces(source: string): Set<string> {
  return new Set(
    usingDirectives(source)
      .filter((d) => !d.isStatic && !d.alias)
      .map((d) => d.namespace),
  )
}

/**
 * solution.cs: the learner's usings, then the rest of their code inside the Solution class.
 * The class opens on the last using line, after its `;`, so learner lines keep their numbers.
 */
export function csharpSolution(source: string): { text: string; lineOffset: number } {
  const last = usingDirectives(source).at(-1)
  const open = 'namespace Learner { public class Solution {'
  if (!last) {
    const before = ['namespace Learner', '{', 'public class Solution', '{']
    return { text: [...before, source, '}', '}', ''].join('\n'), lineOffset: before.length }
  }
  const lines = source.split('\n')
  const text = lines[last.line - 1]!
  lines[last.line - 1] = `${text.slice(0, last.end)} ${open}${text.slice(last.end)}`
  return { text: [...lines, '}', '}', ''].join('\n'), lineOffset: 0 }
}

/** The text edit that adds `using ns;`: after the last using, or at the top with a blank line after it. */
export function usingEdit(source: string, ns: string): { offset: number; text: string } {
  const last = usingDirectives(source).at(-1)
  if (!last) return { offset: 0, text: `using ${ns};\n\n` }
  const lines = source.split('\n')
  const offset = lines.slice(0, last.line).join('\n').length
  return { offset, text: `\nusing ${ns};` }
}

export function addUsing(source: string, ns: string): string {
  const { offset, text } = usingEdit(source, ns)
  return source.slice(0, offset) + text + source.slice(offset)
}

export function isNamespace(value: string): boolean {
  return NAMESPACE.test(value)
}

/** The namespaces offered in the editor's "Add using" menu. */
export const NAMESPACE_MENU: { namespace: string; about: string }[] = [
  { namespace: 'System', about: 'Math, Array, Console, string and number helpers' },
  { namespace: 'System.Collections.Generic', about: 'List, Dictionary, HashSet, Queue, Stack, PriorityQueue' },
  { namespace: 'System.Linq', about: 'Where, Select, OrderBy, GroupBy, Sum, ToList…' },
  { namespace: 'System.Text', about: 'StringBuilder' },
  { namespace: 'System.Text.RegularExpressions', about: 'Regex' },
  { namespace: 'System.Numerics', about: 'BigInteger, Complex' },
  { namespace: 'System.Collections.Immutable', about: 'ImmutableArray, ImmutableList, ImmutableDictionary' },
  { namespace: 'System.Collections.Specialized', about: 'BitVector32, OrderedDictionary' },
  { namespace: 'System.Globalization', about: 'CultureInfo, NumberStyles' },
  { namespace: 'System.Text.Json', about: 'JsonSerializer' },
  { namespace: 'System.Buffers', about: 'ArrayPool, SearchValues' },
  { namespace: 'System.Diagnostics', about: 'Stopwatch, Debug' },
]

const byNamespace: Record<string, string[]> = {
  System: [
    'Math', 'MathF', 'Array', 'Console', 'String', 'Char', 'Int32', 'Int64', 'Convert', 'Random', 'Tuple', 'ValueTuple',
    'StringComparison', 'StringComparer', 'Span', 'ReadOnlySpan', 'Memory', 'Index', 'Range', 'Exception',
    'ArgumentException', 'ArgumentNullException', 'ArgumentOutOfRangeException', 'InvalidOperationException',
    'NotImplementedException', 'NotSupportedException', 'Func', 'Action', 'Predicate', 'Comparison', 'Lazy',
    'DateTime', 'TimeSpan', 'Guid', 'HashCode', 'Nullable', 'Enum', 'StringSplitOptions', 'MidpointRounding',
  ],
  'System.Collections.Generic': [
    'List', 'Dictionary', 'HashSet', 'Queue', 'Stack', 'PriorityQueue', 'LinkedList', 'LinkedListNode', 'SortedSet',
    'SortedDictionary', 'SortedList', 'KeyValuePair', 'IEnumerable', 'IList', 'IReadOnlyList', 'ICollection',
    'IDictionary', 'IReadOnlyDictionary', 'ISet', 'IComparer', 'IEqualityComparer', 'Comparer', 'EqualityComparer',
    'CollectionExtensions',
  ],
  'System.Linq': [
    'Enumerable', 'Where', 'Select', 'SelectMany', 'OrderBy', 'OrderByDescending', 'ThenBy', 'ThenByDescending',
    'GroupBy', 'ToList', 'ToArray', 'ToDictionary', 'ToHashSet', 'ToLookup', 'Sum', 'Average', 'Min', 'Max', 'MinBy',
    'MaxBy', 'Count', 'Any', 'All', 'First', 'FirstOrDefault', 'Last', 'LastOrDefault', 'Single', 'SingleOrDefault',
    'Skip', 'Take', 'SkipWhile', 'TakeWhile', 'Distinct', 'DistinctBy', 'Reverse', 'Zip', 'Aggregate', 'Concat',
    'Union', 'Intersect', 'Except', 'Chunk', 'Order', 'OrderDescending', 'SequenceEqual', 'Contains', 'ElementAt',
    'CountBy', 'AggregateBy', 'Index', 'Prepend', 'Append', 'DefaultIfEmpty', 'Cast', 'OfType', 'Join', 'GroupJoin',
  ],
  'System.Text': ['StringBuilder', 'Encoding', 'Rune'],
  'System.Text.RegularExpressions': ['Regex', 'Match', 'MatchCollection', 'Group', 'RegexOptions'],
  'System.Numerics': ['BigInteger', 'Complex', 'BitOperations', 'Vector'],
  'System.Collections.Immutable': [
    'ImmutableArray', 'ImmutableList', 'ImmutableDictionary', 'ImmutableHashSet', 'ImmutableQueue', 'ImmutableStack',
    'ImmutableSortedSet', 'ImmutableSortedDictionary',
  ],
  'System.Collections.Specialized': ['BitVector32', 'OrderedDictionary'],
  'System.Globalization': ['CultureInfo', 'NumberStyles', 'CompareOptions'],
  'System.Text.Json': ['JsonSerializer'],
  'System.Buffers': ['ArrayPool', 'SearchValues'],
  'System.Diagnostics': ['Stopwatch', 'Debug'],
}

// Names in two namespaces (Index) go to the first one listed.
const SYMBOLS = new Map<string, string>()
for (const [ns, names] of Object.entries(byNamespace)) for (const name of names) if (!SYMBOLS.has(name)) SYMBOLS.set(name, ns)

/** The namespace that defines a common type or LINQ method, if we know it. */
export function namespaceForSymbol(name: string): string | null {
  return SYMBOLS.get(name) ?? null
}

// Names that are just as often something already in scope (Math.Max, list.Count, string.Join).
const AMBIGUOUS = new Set(['Min', 'Max', 'Count', 'Contains', 'Reverse', 'Index', 'Join', 'Concat', 'Append', 'Range', 'Match', 'Group', 'Order'])

/**
 * The using to offer for the word under the cursor (the editor's Ctrl+. quick fix), if any.
 * Without a compile error to go on, names that are often something else are skipped.
 */
export function usingForWord(word: string, source: string, banned: readonly string[] = []): string | null {
  const ns = AMBIGUOUS.has(word) ? null : namespaceForSymbol(word)
  if (!ns || importedNamespaces(source).has(ns) || banned.includes(ns)) return null
  return ns
}

/**
 * The using that would fix a "not found" compile error (CS0103, CS0246, CS1061), if we know one.
 * Returns null when the learner already imports it or the challenge bans it.
 */
export function usingFix(message: string, source: string, banned: readonly string[] = []): string | null {
  const m =
    /CS0246: The type or namespace name '([A-Za-z_]\w*)/.exec(message) ??
    /CS0103: The name '([A-Za-z_]\w*)'/.exec(message) ??
    /CS1061: .* does not contain a definition for '([A-Za-z_]\w*)'/.exec(message)
  const ns = m ? namespaceForSymbol(m[1]!) : null
  if (!ns || importedNamespaces(source).has(ns) || banned.includes(ns)) return null
  return ns
}

/** Blanks out comments and string/char literals, keeping every offset and line break. */
function codeOnly(source: string): string {
  const out = source.split('')
  const blank = (from: number, to: number) => {
    for (let i = from; i < to && i < out.length; i++) if (out[i] !== '\n') out[i] = ' '
  }
  let i = 0
  while (i < source.length) {
    const rest = source.slice(i, i + 3)
    if (rest.startsWith('//')) {
      const end = source.indexOf('\n', i)
      const stop = end === -1 ? source.length : end
      blank(i, stop)
      i = stop
    } else if (rest.startsWith('/*')) {
      const end = source.indexOf('*/', i + 2)
      const stop = end === -1 ? source.length : end + 2
      blank(i, stop)
      i = stop
    } else if (rest === '"""') {
      const end = source.indexOf('"""', i + 3)
      const stop = end === -1 ? source.length : end + 3
      blank(i, stop)
      i = stop
    } else if (source[i] === '"' || source[i] === "'") {
      const quote = source[i]!
      const verbatim = source[i - 1] === '@' || (source[i - 1] === '$' && source[i - 2] === '@')
      let j = i + 1
      while (j < source.length && source[j] !== '\n') {
        if (!verbatim && source[j] === '\\') j += 2
        else if (verbatim && source[j] === quote && source[j + 1] === quote) j += 2
        else if (source[j] === quote) break
        else j++
      }
      blank(i, j + 1)
      i = j + 1
    } else i++
  }
  return out.join('')
}

/** The first use of a banned namespace in learner code, in a using or written out in full. */
export function findBannedUse(source: string, banned: readonly string[]): { line: number; column: number; namespace: string } | null {
  if (!banned.length) return null
  const code = codeOnly(source)
  let first: { index: number; namespace: string } | null = null
  for (const ns of banned) {
    const pattern = new RegExp(`(?<![\\w.])${ns.split('.').join('\\s*\\.\\s*')}(?!\\w)`)
    const m = pattern.exec(code)
    if (m && (!first || m.index < first.index)) first = { index: m.index, namespace: ns }
  }
  if (!first) return null
  const before = source.slice(0, first.index).split('\n')
  return { line: before.length, column: before.at(-1)!.length + 1, namespace: first.namespace }
}

export function bannedMessage(ns: string): string {
  return `${ns} isn't allowed in this challenge. Solve it without it.`
}
