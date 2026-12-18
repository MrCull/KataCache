import { describe, expect, it } from 'vitest'
import { codecsFor, declarationsFor, runShape, validateCases, validateMeta, type ChallengeMeta, type TestCase } from './challenge.ts'
import { callText, classStarter, csharpClassInvocation, type ClassEntry } from './classes.ts'
import { csharpHarness } from './csharp.ts'
import { judgeSuite } from './judge.ts'
import { starterFor } from './starters.ts'

const entry: ClassEntry = {
  kind: 'class',
  name: 'LruCache',
  constructor: [{ name: 'capacity', type: 'int32' }],
  methods: [
    { name: 'get', parameters: [{ name: 'key', type: 'int32' }], returns: 'int32' },
    { name: 'put', parameters: [{ name: 'key', type: 'int32' }, { name: 'value', type: 'int32' }], returns: 'void' },
  ],
}

const meta: ChallengeMeta = {
  schemaVersion: 1,
  id: 'lru-cache',
  revision: 1,
  track: 'algorithms',
  title: 'LRU cache',
  summary: 'Evict the least recently used key.',
  aliases: [],
  difficulty: 'medium',
  topics: ['design'],
  languages: ['csharp', 'javascript', 'typescript'],
  entry,
  comparison: { kind: 'exact' },
  provenance: { kind: 'original', licence: 'MIT' },
}

const calls = [['put', 1, 10], ['put', 2, 20], ['get', 1], ['put', 3, 30], ['get', 2]]
const example: TestCase = { id: 'evicts', group: 'example', args: [[2], calls], expected: [null, null, 10, null, -1] }
const cases: TestCase[] = [
  example,
  { ...example, id: 'again' },
  ...Array.from({ length: 8 }, (_, i): TestCase => ({ id: `s${i}`, group: 'submit', args: [[1], [['get', i]]], expected: [-1] })),
]

const problems = (patch: Record<string, unknown>) => validateMeta({ ...meta, entry: { ...entry, ...patch } }).problems.map((p) => p.path)
const caseProblems = (tc: Partial<TestCase>) => {
  const result = validateCases([{ ...example, ...tc }, ...cases.slice(1)], meta)
  return result.problems.map((p) => `${p.path}: ${p.message}`)
}

describe('class entries in challenge.json', () => {
  it('accepts a class with a constructor and methods', () => {
    expect(validateMeta(meta).problems).toEqual([])
    expect(validateMeta({ ...meta, entry: { ...entry, constructor: [] } }).problems).toEqual([])
  })

  it('rejects bad names, unknown fields and types that need a codec', () => {
    expect(problems({ name: 'lruCache' })).toContain('$.entry.name')
    expect(problems({ returns: 'int32' })).toContain('$.entry.returns')
    expect(problems({ methods: [] })).toContain('$.entry.methods')
    expect(problems({ methods: [{ ...entry.methods[0], name: 'Get' }] })).toContain('$.entry.methods[0].name')
    expect(problems({ methods: [{ ...entry.methods[0], name: 'toString' }] })).toContain('$.entry.methods[0].name')
    expect(problems({ methods: [entry.methods[0], entry.methods[0]] })).toContain('$.entry.methods[1].name')
    expect(problems({ methods: [{ ...entry.methods[0], returns: 'list<int32>' }] })).toContain('$.entry.methods[0].returns')
    expect(problems({ constructor: [{ name: 'root', type: 'tree<int32>' }] })).toContain('$.entry.constructor[0].type')
  })

  it('is not a query lab', () => {
    expect(validateMeta({ ...meta, track: 'query-labs' }).problems.map((p) => p.path)).toContain('$.track')
  })
})

describe('class cases', () => {
  it('accepts constructor arguments, calls, and one result per call', () => {
    expect(validateCases(cases, meta).problems).toEqual([])
  })

  it('names the first problem in a case', () => {
    expect(caseProblems({ args: [[2]] })).toEqual(['$[0].args: must be [constructorArgs, calls]'])
    expect(caseProblems({ args: [['2'], calls] })).toEqual(['$[0].args[0][0]: expected int32, got string'])
    expect(caseProblems({ args: [[2], []] })).toEqual(['$[0].args[1]: must be a non-empty array of calls'])
    expect(caseProblems({ args: [[2], [['peek']]], expected: [1] })).toEqual(['$[0].args[1][0][0]: must be one of get, put'])
    expect(caseProblems({ args: [[2], [['get']]], expected: [1] })).toEqual(['$[0].args[1][0]: get takes 1 argument'])
    expect(caseProblems({ args: [[2], [['get', true]]], expected: [1] })).toEqual(['$[0].args[1][0][1]: expected int32, got boolean'])
    expect(caseProblems({ expected: [null] })).toEqual(['$[0].expected: must be an array with one result per call (5)'])
    expect(caseProblems({ expected: [0, null, 10, null, -1] })).toEqual(['$[0].expected[0]: must be null, because put returns nothing'])
    expect(caseProblems({ expected: [null, null, '10', null, -1] })).toEqual(['$[0].expected[2]: expected int32, got string'])
  })
})

describe('judging class cases', () => {
  const judge = (value: unknown) => judgeSuite(meta, [example], [{ caseId: 'evicts', outcome: 'returned', value, stdout: '', durationMs: 1 }]).cases[0]!

  it('passes when every call returns what it should', () => {
    expect(judge({ results: [null, null, 10, null, -1] })).toMatchObject({ verdict: 'passed', actual: [null, null, 10, null, -1] })
  })

  it('names the first call that differs', () => {
    expect(judge({ results: [null, null, 10, null, 20] })).toMatchObject({
      verdict: 'wrong-answer',
      failedCall: 5,
      detail: 'Call 5, get(2): expected -1, got 20.',
    })
  })

  it('reports a call that threw, unless an earlier call was already wrong', () => {
    const threw = judge({ results: [null, null], error: { call: 3, message: 'KeyNotFoundException: 1' } })
    expect(threw).toMatchObject({ verdict: 'error', failedCall: 3 })
    expect(threw.detail).toBe('Call 3, get(1), threw an error.\n\nKeyNotFoundException: 1')
    expect(judge({ results: [], error: { call: 0, message: 'boom' } })).toMatchObject({ verdict: 'error', failedCall: 0, detail: expect.stringMatching(/^The constructor threw/) })
    expect(judge({ results: [null, null, 11], error: { call: 4, message: 'boom' } })).toMatchObject({ verdict: 'wrong-answer', failedCall: 3 })
  })

  it('rejects results of the wrong type or count, and reports that are not call results', () => {
    expect(judge({ results: [null, null, '10', null, -1] })).toMatchObject({ verdict: 'invalid-output', failedCall: 3 })
    expect(judge({ results: [null, null, 10] })).toMatchObject({ verdict: 'invalid-output' })
    expect(judge([null, null, 10, null, -1])).toMatchObject({ verdict: 'invalid-output' })
    expect(judge({ results: [], error: { call: 'one' } })).toMatchObject({ verdict: 'invalid-output' })
  })
})

describe('class starters and runner shape', () => {
  it('writes a class with every member for each language', () => {
    expect(classStarter(entry, 'typescript')).toBe(`export class LruCache {
  constructor(capacity: number) {
    // Your code here
  }

  get(key: number): number {
    // Your code here
    return 0
  }

  put(key: number, value: number): void {
    // Your code here
  }
}
`)
    expect(classStarter(entry, 'javascript')).toContain(`  /**
   * @param {number} key
   * @param {number} value
   * @returns {void}
   */
  put(key, value) {`)
    expect(classStarter(entry, 'csharp')).toBe(`using System;

public class LruCache
{
    public LruCache(int capacity)
    {
        // Your code here
    }

    public int Get(int key)
    {
        // Your code here
        return 0;
    }

    public void Put(int key, int value)
    {
        // Your code here
    }
}
`)
    expect(classStarter(entry, 'python')).toBe(`class LruCache:
    def __init__(self, capacity: int):
        # Your code here
        pass

    def get(self, key: int) -> int:
        # Your code here
        return 0

    def put(self, key: int, value: int) -> None:
        # Your code here
        pass
`)
    // A class has no function style to choose.
    expect(starterFor(meta, 'csharp', 'arrow')).toBe(starterFor(meta, 'csharp', 'standard'))
  })

  it('tells the runner the class, its codecs and its void methods', () => {
    expect(codecsFor(meta)).toEqual({ params: ['json', 'json'], returns: 'json' })
    expect(runShape(meta)).toEqual({ entry: 'LruCache', codecs: { params: ['json', 'json'], returns: 'json' }, classEntry: { voidMethods: ['put'] } })
    expect(declarationsFor(meta)).toBe('')
  })

  it('drives the learner class from the C# harness', () => {
    const invocation = csharpClassInvocation(entry, 'Learner.Solution')
    expect(invocation).toContain('new Learner.Solution.LruCache(Codec.Json<int>(c[0]))')
    expect(invocation).toContain('"get" => Codec.Out(o.Get(Codec.Json<int>(c[1]))),')
    expect(invocation).toContain('"put" => Calls.Void(() => o.Put(Codec.Json<int>(c[1]), Codec.Json<int>(c[2]))),')
    expect(csharpHarness(meta)).toContain('public static class Calls')
  })

  it('spells calls for the learner', () => {
    expect(callText(['put', 1, 'a'])).toBe('put(1, "a")')
    expect(callText(['put', 1, 'a'], 'csharp')).toBe('Put(1, "a")')
    expect(callText(['hasPrefix', 'ca'], 'python')).toBe('has_prefix("ca")')
  })
})
