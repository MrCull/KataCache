import { describe, expect, it } from 'vitest'
import { rowsDifference, valueDifference } from './difference.ts'
import { parseType } from './types.ts'

const differ = (type: string, expected: unknown, actual: unknown) => valueDifference(parseType(type)!, expected, actual)
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i)

describe('where a wrong answer differs', () => {
  it.each([
    ['a wrong item', [1, 7, 3], [1, 9, 3], 'At index 1, expected 7 but got 9.'],
    ['a wrong item and length', [1, 7, 3], [1, 9], 'At index 1, expected 7 but got 9. There are 2 items, not 3.'],
    ['one missing from the middle', [1, 2, 3], [1, 3], '1 item is missing: 2, expected at index 1.'],
    ['several missing from the end', [1, 2, 3], [1], '2 items are missing. The first is 2, expected at index 1.'],
    ['one extra', [1, 2], [1, 2, 2], "1 item shouldn't be there: 2, at index 2."],
    ['several extra', [5], [4, 5, 6], "2 items shouldn't be there. The first is 4, at index 0."],
    ['the wrong order', [1, 2, 3], [1, 3, 2], 'The items are right but in the wrong order. At index 1, expected 2 but got 3.'],
    ['an empty answer', [1, 2], [], null],
    ['an answer that should be empty', [], [1, 2], null],
  ])('arrays: %s', (_, expected, actual, said) => {
    expect(differ('int32[]', expected, actual)).toBe(said)
    expect(differ('list<int32>', expected, actual)).toBe(said)
  })

  it.each([
    ['a wrong character', 'kitten', 'kitchen', 'At index 3, expected "t" but got "c". There are 7 characters, not 6.'],
    ['a missing character', 'abcd', 'abd', '1 character is missing: "c", expected at index 2.'],
    ['a trailing space', 'abc', 'abc ', '1 character shouldn\'t be there: " ", at index 3.'],
    ['a character that can’t be seen', 'abc', 'ab\u200bc', '1 character shouldn\'t be there: "\\u{200b}", at index 2.'],
    ['a reversed text', 'abc', 'cba', 'The characters are right but in the wrong order. At index 0, expected "a" but got "c".'],
    ['unrelated texts', 'high', 'low', null],
  ])('strings: %s', (_, expected, actual, said) => {
    expect(differ('string', expected, actual)).toBe(said)
  })

  it('shows short inner values whole, and looks inside long ones', () => {
    expect(differ('int32[][]', [[1], [2, 3]], [[1], [2, 4]])).toBe('At index 1, expected [2,3] but got [2,4].')
    const wrong = upTo(50).with(40, -1)
    expect(differ('int32[][]', [[1], upTo(50)], [[1], wrong])).toBe('At index 1: at index 40, expected 40 but got -1.')
    expect(differ('string[]', ['a'.repeat(80)], ['a'.repeat(79)])).toBe('At index 0: 1 character is missing: "a", expected at index 79.')
  })

  it('adds nothing for single values, or trees, whose indexes mean little', () => {
    expect(differ('int32', 1, 2)).toBeNull()
    expect(differ('boolean', true, false)).toBeNull()
    expect(differ('tree<int32>', [1, 2], [1, 3])).toBeNull()
  })

  it('names rows and columns as the results table does', () => {
    const columns = ['CustomerId', 'TotalPence']
    const row = (customerId: number, totalPence: number) => ({ customerId, totalPence })
    const rows = [row(3, 900), row(1, 500), row(2, 500)]
    expect(rowsDifference(columns, rows, [row(3, 900), row(1, 700), row(2, 500)])).toBe('In TotalPence on row 2, expected 500 but got 700.')
    expect(rowsDifference(columns, rows, [row(3, 900), row(4, 700), row(2, 500)])).toBe('In CustomerId on row 2, expected 1 but got 4. 1 other column differs there too.')
    expect(rowsDifference(columns, rows, [row(3, 900), row(2, 500)])).toBe('1 row is missing: CustomerId 1, TotalPence 500, expected on row 2.')
    // Key order in a row means nothing.
    expect(rowsDifference(columns, rows, [row(3, 900), row(2, 500), { totalPence: 500, customerId: 1 }])).toBe(
      'The rows are right but in the wrong order. In CustomerId on row 2, expected 1 but got 2.',
    )
    expect(rowsDifference(columns, rows, [])).toBeNull()
  })
})
