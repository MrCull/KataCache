import { describe, expect, it } from 'vitest'
import { toggleLineComment } from './comment.ts'

/** Applies the toggle to text with the selection marked by [ and ], or a caret by |. */
function toggle(marked: string, marker = '//') {
  const caret = marked.indexOf('|')
  const start = caret >= 0 ? caret : marked.indexOf('[')
  const plain = marked.replace(/[|[\]]/g, '')
  const end = caret >= 0 ? caret : marked.indexOf(']') - 1
  const result = toggleLineComment(plain, start, end, marker)
  if (result.start === result.end) return result.text.slice(0, result.start) + '|' + result.text.slice(result.start)
  return result.text.slice(0, result.start) + '[' + result.text.slice(result.start, result.end) + ']' + result.text.slice(result.end)
}

describe('toggleLineComment', () => {
  it('comments the caret’s line and keeps the caret on the same character', () => {
    expect(toggle('a\n  let x| = 1\nb')).toBe('a\n  // let x| = 1\nb')
  })

  it('uncomments a commented line, with or without the space', () => {
    expect(toggle('  // let x| = 1')).toBe('  let x| = 1')
    expect(toggle('  //let x| = 1')).toBe('  let x| = 1')
  })

  it('comments a block at its shallowest indent and skips blank lines', () => {
    expect(toggle('[if (a) {\n\n  b()\n}]')).toBe('[// if (a) {\n\n//   b()\n// }]')
  })

  it('uncomments a block only when every line is commented', () => {
    expect(toggle('[// a\n\n  // b]')).toBe('[a\n\n  b]')
    expect(toggle('[// a\nb]')).toBe('[// // a\n// b]')
  })

  it('leaves out the line a selection ends at the start of', () => {
    expect(toggle('[a\n]b')).toBe('[// a\n]b')
  })

  it('uses the language’s marker', () => {
    expect(toggle('    retur|n x', '#')).toBe('    # retur|n x')
    expect(toggle('-- SELECT| 1', '--')).toBe('SELECT| 1')
  })

  it('comments an empty line', () => {
    expect(toggle('a\n|\nb')).toBe('a\n// |\nb')
  })
})
