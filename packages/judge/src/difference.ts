/**
 * Says in words where a wrong answer first differs, for the learner to act on:
 * "At index 3, expected 7 but got 9." Everything it says is a plain fact about
 * the two values; it never guesses at the cause
 * (docs/decisions/2026-12-21-failure-details.md).
 */
import { jsonKey } from './query.ts'
import type { ValueType } from './types.ts'

/** Values up to this long are shown whole; longer ones are searched for the part that differs. */
const MAX_SHOWN = 60

/** Null when there's nothing to add to seeing both values: single numbers and booleans, or an empty side. */
export function valueDifference(type: ValueType, expected: unknown, actual: unknown): string | null {
  // An index into a tree's level order says nothing about where the node sits.
  return type.kind === 'tree' ? null : difference(expected, actual)
}

/** The same for a query lab's rows, naming columns as the results table does. */
export function rowsDifference(columns: string[], expected: Record<string, unknown>[], actual: Record<string, unknown>[]): string | null {
  const cells = (rows: Record<string, unknown>[]) => rows.map((r) => columns.map((c) => r[jsonKey(c)]))
  return sequenceDifference(cells(expected), cells(actual), {
    noun: 'row',
    at: (i) => `on row ${i + 1}`,
    show: (row) => columns.map((c, i) => `${c} ${show(row[i])}`).join(', '),
    mismatch: (e, a, at) => {
      const wrong = e.flatMap((v, i) => (v === a[i] ? [] : [i]))
      const first = wrong[0]!
      const others = wrong.length - 1
      return mismatch(e[first], a[first], `in ${columns[first]} ${at}`) + (others ? ` ${others} other ${others === 1 ? 'column differs' : 'columns differ'} there too.` : '')
    },
  })
}

function difference(expected: unknown, actual: unknown): string | null {
  const at = (i: number) => `at index ${i}`
  if (Array.isArray(expected) && Array.isArray(actual)) return sequenceDifference(expected, actual, { noun: 'item', at, show, mismatch })
  if (typeof expected === 'string' && typeof actual === 'string') {
    const [e, a] = [Array.from(expected), Array.from(actual)]
    // Two unrelated words: spelling out their first letters helps nobody.
    if (e[0] !== a[0] && !isPartOf(a, e) && !isPartOf(e, a) && !sameItems(e, a)) return null
    return sequenceDifference(e, a, { noun: 'character', at, show, mismatch })
  }
  return null
}

type Items<T> = {
  noun: string
  /** Where item `i` is, with its preposition: "at index 3". */
  at: (i: number) => string
  show: (item: T) => string
  /** A sentence on how the two items at one place differ. */
  mismatch: (expected: T, actual: T, at: string) => string
}

function sequenceDifference<T>(expected: T[], actual: T[], { noun, at, show, mismatch }: Items<T>): string | null {
  if (!expected.length || !actual.length) return null
  const [e, a] = [expected.map((v) => JSON.stringify(v)), actual.map((v) => JSON.stringify(v))]
  const i = e.findIndex((v, k) => v !== a[k])
  const first = i === -1 ? e.length : i
  const gap = Math.abs(e.length - a.length)
  const nouns = gap === 1 ? noun : `${noun}s`
  if (isPartOf(a, e)) {
    const item = `${show(expected[first]!)}, expected ${at(first)}`
    return gap === 1 ? `1 ${noun} is missing: ${item}.` : `${gap} ${nouns} are missing. The first is ${item}.`
  }
  if (isPartOf(e, a)) {
    const item = `${show(actual[first]!)}, ${at(first)}`
    return gap === 1 ? `1 ${noun} shouldn't be there: ${item}.` : `${gap} ${nouns} shouldn't be there. The first is ${item}.`
  }
  const where = mismatch(expected[first]!, actual[first]!, at(first))
  if (sameItems(e, a)) return `The ${noun}s are right but in the wrong order. ${where}`
  return gap ? `${where} There are ${a.length} ${noun}s, not ${e.length}.` : where
}

/** Whether `part` is `whole` with some items left out, the rest in order. */
function isPartOf(part: string[], whole: string[]): boolean {
  if (part.length >= whole.length) return false
  let k = 0
  for (const v of whole) if (v === part[k]) k++
  return k === part.length
}

function sameItems(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  const sorted = [...b].sort()
  return [...a].sort().every((v, i) => v === sorted[i])
}

function mismatch(expected: unknown, actual: unknown, at: string): string {
  const place = at.charAt(0).toUpperCase() + at.slice(1)
  // Two long values cut short could look the same, so say where inside them they differ.
  if (Math.max(text(expected).length, text(actual).length) > MAX_SHOWN) {
    const inner = difference(expected, actual)
    if (inner) return `${place}: ${inner.charAt(0).toLowerCase()}${inner.slice(1)}`
  }
  return `${place}, expected ${show(expected)} but got ${show(actual)}.`
}

function show(value: unknown): string {
  const whole = text(value)
  return whole.length > MAX_SHOWN ? `${whole.slice(0, MAX_SHOWN)}…` : whole
}

/** JSON, with characters that can't be seen (zero-width, no-break space…) spelled out as escapes. */
function text(value: unknown): string {
  return JSON.stringify(value).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]|(?! )\p{Zs}/gu, (c) => `\\u{${c.codePointAt(0)!.toString(16)}}`)
}
