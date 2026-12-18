import { describe, expect, it } from 'vitest'
import type { ChallengeMeta, Language } from './challenge.ts'
import { FUNCTION_STYLES, isStarter, starterFor, starters } from './starters.ts'
import { convertStyle, detectStyle } from './styles.ts'

const meta = {
  languages: ['javascript', 'typescript', 'csharp'],
  entry: {
    kind: 'function',
    name: 'pairSum',
    parameters: [
      { name: 'numbers', type: 'int32[]' },
      { name: 'target', type: 'int32' },
    ],
    returns: 'int32[]',
  },
} as ChallengeMeta

const LANGS: Language[] = ['javascript', 'typescript', 'csharp']
const js = (source: string, to: 'standard' | 'arrow') => convertStyle(source, 'javascript', 'pairSum', to)
const ts = (source: string, to: 'standard' | 'arrow') => convertStyle(source, 'typescript', 'pairSum', to)
const cs = (source: string, to: 'standard' | 'arrow') => convertStyle(source, 'csharp', 'pairSum', to)

describe('starters', () => {
  it('return a placeholder, so they compile and run as written', () => {
    expect(starters(meta).typescript).toBe('export function pairSum(numbers: number[], target: number): number[] {\n  // Your code here\n  return []\n}\n')
    expect(starters(meta).csharp).toBe('using System;\n\npublic int[] PairSum(int[] numbers, int target)\n{\n    // Your code here\n    return [];\n}\n')
  })

  it('come in the arrow style for every language', () => {
    expect(starterFor(meta, 'javascript', 'arrow')).toMatch(/\*\/\nexport const pairSum = \(numbers, target\) => \{\n {2}\/\/ Your code here\n {2}return \[\]\n\}\n$/)
    expect(starterFor(meta, 'typescript', 'arrow')).toBe(
      'export const pairSum = (numbers: number[], target: number): number[] => {\n  // Your code here\n  return []\n}\n',
    )
    expect(starterFor(meta, 'csharp', 'arrow')).toBe('using System;\n\npublic int[] PairSum(int[] numbers, int target) =>\n    []; // Your code here\n')
  })

  it('return the simplest value of each type', () => {
    const returning = (returns: string, language: Language) => starterFor({ entry: { ...meta.entry, returns } } as ChallengeMeta, language)
    expect(returning('int32', 'csharp')).toContain('return 0;')
    expect(returning('boolean', 'typescript')).toContain('return false\n')
    expect(returning('string', 'csharp')).toContain('return "";')
    expect(returning('string', 'javascript')).toContain("return ''\n")
    expect(returning('int32[][]', 'csharp')).toContain('return [];')
    expect(returning('list<int32>', 'csharp')).toContain('return null;')
    expect(returning('tree<int32>', 'typescript')).toContain('return null\n')
  })

  it('in Python use snake_case names and type hints, and return the simplest value', () => {
    expect(starterFor(meta, 'python')).toBe('def pair_sum(numbers: list[int], target: int) -> list[int]:\n    # Your code here\n    return []\n')
    const returning = (returns: string) => starterFor({ entry: { ...meta.entry, returns } } as ChallengeMeta, 'python')
    expect(returning('boolean')).toContain('-> bool:\n    # Your code here\n    return False\n')
    expect(returning('string')).toContain('-> str:\n    # Your code here\n    return ""\n')
    expect(returning('string[][]')).toContain('-> list[list[str]]:')
  })

  it('in Python name the predefined node classes, and wrap a long signature one parameter a line', () => {
    const merge = {
      entry: { kind: 'function', name: 'mergeSortedLists', parameters: [{ name: 'first', type: 'list<int32>' }, { name: 'second', type: 'list<int32>' }], returns: 'list<int32>' },
    } as ChallengeMeta
    expect(starterFor(merge, 'python')).toBe(
      '# ListNode is predefined: ListNode(val=0, next=None)\n\ndef merge_sorted_lists(\n    first: ListNode | None,\n    second: ListNode | None,\n) -> ListNode | None:\n    # Your code here\n    return None\n',
    )
    expect(isStarter(merge, 'python', starterFor(merge, 'python'))).toBe(true)
  })

  it.each(LANGS)('in %s are recognised, whatever the style, until edited', (language) => {
    for (const { style } of FUNCTION_STYLES[language]) expect(isStarter(meta, language, `\n${starterFor(meta, language, style)}  `)).toBe(true)
    expect(isStarter(meta, language, '')).toBe(true)
    expect(isStarter(meta, language, starterFor(meta, language).replace('[]', '[1]'))).toBe(false)
  })

  it.each(LANGS)('in %s are detected and convert into each other exactly', (language) => {
    for (const { style } of FUNCTION_STYLES[language]) {
      const source = starterFor(meta, language, style)
      expect(detectStyle(source, language, 'pairSum')).toBe(style)
      for (const { style: to } of FUNCTION_STYLES[language]) {
        expect(convertStyle(source, language, 'pairSum', to)).toBe(starterFor(meta, language, to))
      }
    }
  })
})

describe('JavaScript and TypeScript', () => {
  const solved = `// helper above
const key = (n) => \`\${n}\`

export function pairSum(numbers, target) {
  const seen = new Map() // {
  for (const [i, n] of numbers.entries()) {
    if (seen.has(target - n)) return [seen.get(target - n), i]
    seen.set(n, i)
  }
  return ["}", key(1)].length ? [] : []
}

console.log(pairSum([1, 2], 3))
`

  it('round-trips a full solution, leaving the rest of the file alone', () => {
    const arrow = js(solved, 'arrow')!
    expect(arrow).toContain('export const pairSum = (numbers, target) => {\n  const seen')
    expect(arrow).toContain('console.log(pairSum([1, 2], 3))')
    expect(detectStyle(arrow, 'javascript', 'pairSum')).toBe('arrow')
    expect(js(arrow, 'standard')).toBe(solved)
  })

  it('keeps TypeScript types and generics', () => {
    const source = 'export function pairSum<T>(numbers: T[], target: number): ListNode | null {\n  return null\n}\n'
    const arrow = ts(source, 'arrow')!
    expect(arrow).toBe('export const pairSum = <T>(numbers: T[], target: number): ListNode | null => {\n  return null\n}\n')
    expect(ts(arrow, 'standard')).toBe(source)
  })

  it('handles template literals with nested braces and strings', () => {
    const source = 'export function pairSum(a) {\n  return `x${ {a: "}"}.a }y` + `}`\n}\n'
    expect(js(js(source, 'arrow')!, 'standard')).toBe(source)
  })

  it('refuses code whose meaning would change', () => {
    expect(js('export function pairSum() {\n  return arguments.length\n}\n', 'arrow')).toBeNull()
    expect(js('export function pairSum() {\n  return this\n}\n', 'arrow')).toBeNull()
    // An expression body, a function expression, or async: left to the learner.
    expect(js('export const pairSum = (a, b) => [a, b]\n', 'standard')).toBeNull()
    expect(js('export const pairSum = function (a) {\n  return a\n}\n', 'standard')).toBeNull()
    expect(js('export async function pairSum(a) {\n  return a\n}\n', 'arrow')).toBeNull()
  })

  it('ignores the name in comments and strings, and other functions', () => {
    const source = '// export const pairSum = () => {}\nconst s = "export function pairSum() {}"\nexport function other() {}\nexport function pairSum() {\n  return []\n}\n'
    expect(detectStyle(source, 'javascript', 'pairSum')).toBe('standard')
    expect(js(source, 'arrow')).toContain('export const pairSum = () => {\n  return []')
    expect(js(source, 'arrow')).toContain('export function other() {}')
  })

  it("gives up when the entry point can't be found or is defined twice", () => {
    expect(detectStyle('function pairSum() {}', 'javascript', 'pairSum')).toBeNull()
    expect(js('export function pairSum() {}\nexport const pairSum = () => {}\n', 'arrow')).toBeNull()
    expect(js('export function pairSum() {', 'arrow')).toBeNull()
  })
})

describe('C#', () => {
  it('turns a single return into an expression body and back', () => {
    const block = 'public int[] PairSum(int[] numbers, int target)\n{\n    return numbers.Where(n => n > target).ToArray();\n}\n'
    const arrow = cs(block, 'arrow')!
    expect(arrow).toBe('public int[] PairSum(int[] numbers, int target) =>\n    numbers.Where(n => n > target).ToArray();\n')
    expect(detectStyle(arrow, 'csharp', 'pairSum')).toBe('arrow')
    expect(cs(arrow, 'standard')).toBe(block)
  })

  it('indents from the line the method starts on when its parameters wrap', () => {
    const block = 'public int[] PairSum(\n    int[] numbers,\n    int target)\n{\n    return [];\n}\n'
    const arrow = cs(block, 'arrow')!
    expect(arrow).toBe('public int[] PairSum(\n    int[] numbers,\n    int target) =>\n    [];\n')
    expect(cs(arrow, 'standard')).toBe(block)
  })

  it('keeps a throw, strings with semicolons and other members', () => {
    const block = 'private int Helper() => 1;\n\npublic int[] PairSum(int[] numbers, int target)\n{\n    throw new Exception("a; b }");\n}\n'
    const arrow = cs(block, 'arrow')!
    expect(arrow).toBe('private int Helper() => 1;\n\npublic int[] PairSum(int[] numbers, int target) =>\n    throw new Exception("a; b }");\n')
    expect(cs(arrow, 'standard')).toBe(block)
  })

  it('turns an expression body with a switch or block lambda back into a return', () => {
    const arrow = 'public int[] PairSum(int[] numbers, int target) => target switch\n{\n    0 => [],\n    _ => numbers.Select(n => { var m = n; return m; }).ToArray(),\n};\n'
    const block = cs(arrow, 'standard')!
    expect(block).toMatch(/^public int\[\] PairSum\(int\[\] numbers, int target\)\n\{\n {4}return target switch\n/)
    expect(block).toMatch(/\.ToArray\(\),\n\};\n\}\n$/)
  })

  it('ignores calls to the method, including recursive ones', () => {
    const block = 'public int PairSum(int n)\n{\n    return n <= 0 ? 0 : PairSum(n - 1) + 1;\n}\n'
    expect(cs(block, 'arrow')).toBe('public int PairSum(int n) =>\n    n <= 0 ? 0 : PairSum(n - 1) + 1;\n')
  })

  it('keeps indentation when the method sits in a class', () => {
    const block = 'class X\n{\n    public int PairSum(int n)\n    {\n        return n;\n    }\n}\n'
    const arrow = cs(block, 'arrow')!
    expect(arrow).toBe('class X\n{\n    public int PairSum(int n) =>\n        n;\n}\n')
    expect(cs(arrow, 'standard')).toBe(block)
  })

  it('refuses bodies that are more than one expression, or hold comments', () => {
    expect(cs('public int PairSum(int n)\n{\n    var x = n;\n    return x;\n}\n', 'arrow')).toBeNull()
    expect(cs('public int PairSum(int n)\n{\n    // why\n    return n;\n}\n', 'arrow')).toBeNull()
    expect(cs('public int PairSum(int n)\n{\n    if (n > 0) return 1;\n    return 0;\n}\n', 'arrow')).toBeNull()
  })

  it('treats a block with only comments as not started', () => {
    const block = 'public int PairSum(int n)\n{\n    // thinking about it\n}\n'
    expect(cs(block, 'arrow')).toBe('public int PairSum(int n) =>\n    throw new NotImplementedException(); // Your code here\n')
  })

  it('reads verbatim, interpolated and raw strings', () => {
    const block = 'public string PairSum(int n)\n{\n    return @"a""}" + $"{n};" + """\n    }; "\n    """;\n}\n'
    expect(cs(cs(block, 'arrow')!, 'standard')).toBe(block)
  })
})
