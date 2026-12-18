import { loadPyodide } from 'pyodide'
import { describe, expect, it } from 'vitest'
import { PythonRunner, type PythonCase } from './index.ts'

const runner = PythonRunner.create(await loadPyodide())
const json = (n: number) => ({ params: Array<'json'>(n).fill('json'), returns: 'json' as const })
const run = (source: string, testCase: PythonCase, seconds = 5) => {
  expect(runner.compile(source)).toBeNull()
  return runner.run(testCase, seconds, 64 * 1024)
}

describe('PythonRunner', () => {
  it('calls the snake_case function and captures what it prints', () => {
    const source = 'def pair_sum(numbers, target):\n    print("checking", len(numbers))\n    return [0, 1]\n'
    expect(run(source, { entry: 'pairSum', codecs: json(2), args: [[2, 7], 9] })).toMatchObject({ outcome: 'returned', value: [0, 1], stdout: 'checking 2\n' })
  })

  it('reports a syntax error with its line and column, before running anything', () => {
    expect(runner.compile('def f(:\n    pass\n')).toMatchObject({ line: 1, message: expect.stringContaining('SyntaxError') })
  })

  it('reports an exception with the line it was raised on', () => {
    const out = run('def f(n):\n    return n // 0\n', { entry: 'f', codecs: json(1), args: [1] })
    expect(out).toMatchObject({ outcome: 'threw', error: expect.stringMatching(/^Line 2: ZeroDivisionError/) })
  })

  it('stops a loop that never ends at the deadline', () => {
    expect(run('def f():\n    while True:\n        pass\n', { entry: 'f', codecs: json(0), args: [] }, 0.2)).toMatchObject({ outcome: 'timeout' })
  })

  it('builds lists and trees from their wire form and encodes the nodes it returns', () => {
    const reverse = 'def reverse(head):\n    prev = None\n    while head:\n        head.next, prev, head = prev, head, head.next\n    return prev\n'
    expect(run(reverse, { entry: 'reverse', codecs: { params: ['list'], returns: 'list' }, args: [[1, 2, 3]] })).toMatchObject({ value: [3, 2, 1] })
    const same = 'def same(root):\n    return root\n'
    expect(run(same, { entry: 'same', codecs: { params: ['tree'], returns: 'tree' }, args: [[1, null, 2, 3]] })).toMatchObject({ value: [1, null, 2, 3] })
  })

  it('refuses a return value that is not plain JSON', () => {
    expect(run('def f():\n    return {1, 2}\n', { entry: 'f', codecs: json(0), args: [] })).toMatchObject({ outcome: 'threw', error: expect.stringContaining('TypeError') })
  })

  it('drives a class through its calls, ignoring the results of void methods', () => {
    const source = 'class Counter:\n    def __init__(self, start):\n        self.n = start\n    def add_one(self):\n        self.n += 1\n    def value(self):\n        return self.n\n'
    const out = run(source, { entry: 'Counter', codecs: json(2), classEntry: { voidMethods: ['addOne'] }, args: [[5], [['addOne'], ['value']]] })
    expect(out).toMatchObject({ outcome: 'returned', value: { results: [null, 6] } })
  })

  it('runs each case in fresh globals', () => {
    const source = 'seen = []\ndef f(n):\n    seen.append(n)\n    return len(seen)\n'
    expect(run(source, { entry: 'f', codecs: json(1), args: [1] })).toMatchObject({ value: 1 })
    expect(runner.run({ entry: 'f', codecs: json(1), args: [2] }, 5, 1024)).toMatchObject({ value: 1 })
  })
})
