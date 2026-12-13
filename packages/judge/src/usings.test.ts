import { describe, expect, it } from 'vitest'
import {
  addUsing,
  csharpSolution,
  findBannedUse,
  importedNamespaces,
  namespaceForSymbol,
  usingDirectives,
  usingFix,
  usingForWord,
} from './usings.ts'

const method = 'public int F(int[] a)\n{\n    return a.Sum();\n}\n'

describe('using directives', () => {
  it('reads the usings at the top, past blank and comment lines', () => {
    const source = 'using System;\n\n// LINQ for Sum\nusing System.Linq; // trailing note\n' + method
    expect(usingDirectives(source).map((d) => [d.line, d.namespace])).toEqual([
      [1, 'System'],
      [4, 'System.Linq'],
    ])
    expect(importedNamespaces(source)).toEqual(new Set(['System', 'System.Linq']))
  })

  it('stops at the first member, so later usings are left to the compiler', () => {
    expect(usingDirectives(method + 'using System.Text;\n')).toEqual([])
  })

  it('understands static and alias directives but only counts plain ones as imports', () => {
    const source = 'using static System.Math;\nusing L = System.Linq;\nusing System . Text ;\n'
    expect(usingDirectives(source).map((d) => [d.namespace, d.isStatic, d.alias])).toEqual([
      ['System.Math', true, null],
      ['System.Linq', false, 'L'],
      ['System.Text', false, null],
    ])
    expect(importedNamespaces(source)).toEqual(new Set(['System.Text']))
  })

  it('handles Windows line endings', () => {
    expect(importedNamespaces('using System;\r\nusing System.Linq;\r\n' + method)).toEqual(new Set(['System', 'System.Linq']))
  })
})

describe('csharpSolution', () => {
  it('opens the class on the last using line, so learner lines keep their numbers', () => {
    const { text, lineOffset } = csharpSolution('using System;\nusing System.Linq; // note\n\n' + method)
    expect(lineOffset).toBe(0)
    const lines = text.split('\n')
    expect(lines[1]).toBe('using System.Linq; namespace Learner { public class Solution { // note')
    expect(lines[3]).toBe('public int F(int[] a)')
    expect(text.trimEnd().endsWith('}\n}')).toBe(true)
  })

  it('imports nothing when the learner writes no usings', () => {
    const { text, lineOffset } = csharpSolution(method)
    expect(text).not.toContain('using')
    expect(text.split('\n')[lineOffset]).toBe('public int F(int[] a)')
  })
})

describe('addUsing', () => {
  it('adds after the last using', () => {
    expect(addUsing('using System;\n\n' + method, 'System.Linq')).toBe('using System;\nusing System.Linq;\n\n' + method)
  })

  it('adds at the top, with a blank line, when there are none', () => {
    expect(addUsing(method, 'System.Linq')).toBe('using System.Linq;\n\n' + method)
  })

  it('works when the file is only usings', () => {
    expect(addUsing('using System;', 'System.Text')).toBe('using System;\nusing System.Text;')
  })
})

describe('usingFix', () => {
  it('suggests the namespace for missing types, names and LINQ methods', () => {
    expect(usingFix("CS0246: The type or namespace name 'List<>' could not be found (are you missing a using directive or an assembly reference?)", method)).toBe(
      'System.Collections.Generic',
    )
    expect(usingFix("CS0103: The name 'Math' does not exist in the current context", method)).toBe('System')
    expect(
      usingFix(
        "CS1061: 'int[]' does not contain a definition for 'Sum' and no accessible extension method 'Sum' accepting a first argument of type 'int[]' could be found",
        method,
      ),
    ).toBe('System.Linq')
  })

  it('suggests nothing when already imported, banned or unknown', () => {
    const msg = "CS0103: The name 'Math' does not exist in the current context"
    expect(usingFix(msg, 'using System;\n' + method)).toBeNull()
    expect(usingFix("CS1061: 'int[]' does not contain a definition for 'Sum' and…", method, ['System.Linq'])).toBeNull()
    expect(usingFix("CS0103: The name 'total' does not exist in the current context", method)).toBeNull()
    expect(namespaceForSymbol('Regex')).toBe('System.Text.RegularExpressions')
  })
})

describe('findBannedUse', () => {
  it('finds a banned namespace in a using or written out in full', () => {
    expect(findBannedUse('using System;\nusing System.Linq;\n', ['System.Linq'])).toEqual({ line: 2, column: 7, namespace: 'System.Linq' })
    expect(findBannedUse('int F(int[] a) => System .Linq.Enumerable.Sum(a);', ['System.Linq'])?.column).toBe(19)
    expect(findBannedUse('using static System.Linq.Enumerable;', ['System.Linq'])).not.toBeNull()
  })

  it('ignores comments, strings and look-alike names', () => {
    const source = [
      '// System.Linq is banned',
      '/* System.Linq */',
      'string a = "System.Linq";',
      'string b = @"System.Linq ""quoted""";',
      'string c = """System.Linq""";',
      'var d = MySystem.Linq + System.LinqLike;',
    ].join('\n')
    expect(findBannedUse(source, ['System.Linq'])).toBeNull()
  })
})

describe('usingForWord', () => {
  it('offers the namespace for a known type under the cursor', () => {
    expect(usingForWord('StringBuilder', method)).toBe('System.Text')
    expect(usingForWord('StringBuilder', 'using System.Text;\n' + method)).toBeNull()
  })

  it('skips names that are often something else, like Math.Max', () => {
    expect(usingForWord('Max', method)).toBeNull()
    expect(usingFix("CS1061: 'int[]' does not contain a definition for 'Max' and…", method)).toBe('System.Linq')
  })
})
