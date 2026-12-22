import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { javaApi } from '../../../../../scripts/java-api.ts'
import { JavaLibrary } from './api.ts'
import { completeJava } from './complete.ts'

const repo = join(import.meta.dirname, '../../../../..')
const library = new JavaLibrary(javaApi(join(repo, 'apps/runner')))

const EXTRA = `
class Box<T> { T value; Box(T v) { value = v; } <R> Box<R> map(Function<? super T, ? extends R> f) { return new Box<>(f.apply(value)); } }
enum Color { RED, GREEN; int shade; }
record Point(int x, String name) {}`

/** Suggestions where `|` stands, in a method body of a Solution class. */
function at(body: string, imports = 'import java.util.*; import java.util.function.*; import java.util.stream.*;') {
  const text = `${imports}\nclass Solution {\n    private int[] memo;\n    int solve(int[] numbers, String word) {\n        ${body}\n    }\n    static int helper(int n) { return n; }\n}\n${EXTRA}\n`
  const offset = text.indexOf('|')
  return completeJava(text.slice(0, offset) + text.slice(offset + 1), offset, library)
}
const labels = (body: string, imports?: string) => at(body, imports).map((s) => s.label)

describe('members after a dot', () => {
  it.each([
    ['word.|', 'charAt', 'getKey'],
    ['numbers.|', 'length', 'size'],
    ['Map<String, List<Integer>> m = new HashMap<>(); m.get(word).|', 'add', 'charAt'],
    ['Map<String, Integer> m = new HashMap<>(); for (var e : m.entrySet()) { e.| }', 'getValue', 'size'],
    ['Map<String, Integer> m = new HashMap<>(); m.computeIfAbsent("a", k -> k.|)', 'length', 'intValue'],
    ['Arrays.stream(numbers).boxed().collect(Collectors.toList()).|', 'get', 'boxed'],
    ['List<String> l = List.of("a"); l.stream().map(String::length).filter(n -> n.|)', 'intValue', 'charAt'],
    ['PriorityQueue<ListNode> q = new PriorityQueue<>((a, b) -> a.|)', 'next', 'peek'],
    ['new StringBuilder(word).reverse().|', 'append', 'charCount'],
    ['new Box<>("a").map(x -> x.length()).value.|', 'intValue', 'charAt'],
    ['Color c = Color.RED; c.|', 'ordinal', 'RED'],
    ['new Point(1, "a").name().|', 'length', 'x'],
    ['Object o = word; if (o instanceof String s) s.|', 'length', 'next'],
    ['Math.|', 'max', 'charAt'],
    ['Color.|', 'RED', 'ordinal'],
    ['this.|', 'memo', 'numbers'],
    ['List<String> l = null; l.sort(Comparator.comparing(String::|))', 'length', 'CASE_INSENSITIVE_ORDER'],
  ])('%s', (body, has, hasNot) => {
    const found = labels(body)
    expect(found).toContain(has)
    expect(found).not.toContain(hasNot)
  })

  it('keeps suggesting when the next line follows an unfinished one', () => {
    expect(labels('List<Integer> out = new ArrayList<>();\n        out.|\n        int next = 3;')).toContain('add')
  })

  it('shows parameters and result, and counts overloads', () => {
    const put = at('Map<String, Integer> m = new HashMap<>(); m.|').find((s) => s.label === 'put')
    expect(put?.detail).toBe('put(String, Integer): Integer')
    expect(at('word.|').filter((s) => s.label === 'substring')).toMatchObject([{ detail: 'substring(int, int): String (+1 more)' }])
  })

  // teavm-javac doesn't have these, so suggesting them would lead to a compile error.
  it('leaves out what the compiler does not have', () => {
    expect(labels('Integer.|')).not.toContain('sum')
    expect(labels('try {} catch (RuntimeException e) { e.| }').filter((l) => /^getMessage|0$/.test(l))).toEqual([])
    expect(labels('Map.|')).not.toContain('Entry')
  })

  it.each(['mystery.|', 'int n = 1; n.|', 'unknown(word).|', 'double d = 1.|', '// word.|', '/* word.| */', 'String s = "word.|";', "char c = '.|';", 'word.nothing().|'])('suggests nothing for %s', (body) => {
    expect(at(body)).toEqual([])
  })
})

describe('names in scope', () => {
  it('offers variables, own members, imported classes and keywords', () => {
    const found = labels('int total = 0; for (int i = 0; i < 3; i++) { | }')
    for (const name of ['total', 'i', 'numbers', 'memo', 'helper', 'HashMap', 'Math', 'ListNode', 'return']) expect(found).toContain(name)
  })

  it('forgets a variable once its block ends', () => {
    expect(labels('for (int i = 0; i < 3; i++) { int inner = i; } |')).not.toEqual(expect.arrayContaining(['inner']))
    expect(labels('for (int i = 0; i < 3; i++) { int inner = i; } |')).not.toContain('i')
  })

  it('offers only imported classes', () => {
    expect(labels('Hash|', '')).not.toContain('HashMap')
    expect(labels('Hash|', 'import java.util.HashMap;')).toContain('HashMap')
  })

  it('stays out of the way while a new name is typed', () => {
    for (const body of ['int cou|', 'List<Integer> resul|', 'Map<String, Integer> coun|', 'for (int inde|', 'final var tota|']) expect(at(body), body).toEqual([])
    expect(labels('return numb|')).toContain('numbers')
  })
})

describe('every Java reference', () => {
  const files = globSync('challenges/**/*.java', { cwd: repo })

  it('gets each member it uses suggested, finished or cut short', () => {
    expect(files.length).toBeGreaterThan(40)
    const missing: string[] = []
    for (const file of files) {
      const text = readFileSync(join(repo, file), 'utf8')
      for (const use of text.matchAll(/(?<=[\w)\]"])\.([a-zA-Z]\w*)/g)) {
        const start = use.index + 1
        if (/^import|\/\/|^\s*\*/.test(text.slice(text.lastIndexOf('\n', start) + 1, start))) continue
        for (const code of [text, text.slice(0, start) + text.slice(text.indexOf('\n', start)), text.slice(0, start)])
          if (!completeJava(code, start, library).some((s) => s.label === use[1])) missing.push(`${file}: ${use[0]}`)
      }
    }
    expect(missing).toEqual([])
  })

  it('never fails, wherever the cursor is and however the code is broken', () => {
    for (const file of files.slice(0, 12)) {
      const text = readFileSync(join(repo, file), 'utf8')
      for (let i = 0; i <= text.length; i += 5) {
        completeJava(text, i, library)
        completeJava(text.slice(0, i), i, library)
        completeJava(text.slice(i), 0, library)
      }
    }
  }, 60_000)
})
