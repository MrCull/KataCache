import { describe, expect, it } from 'vitest'
import { parseAnalysisCompletions, parseAnalysisDiagnostics } from './analysis.ts'

const diagnostic = { line: 3, column: 17, endLine: 3, endColumn: 22, severity: 'error', message: 'CS0029: Cannot convert' }
const completion = { label: 'Length', kind: 'property', detail: 'int Array.Length' }

describe('parseAnalysisDiagnostics', () => {
  it('accepts well-formed diagnostics', () => {
    expect(parseAnalysisDiagnostics([diagnostic])).toEqual([diagnostic])
    expect(parseAnalysisDiagnostics([])).toEqual([])
  })
  it('rejects malformed replies', () => {
    expect(parseAnalysisDiagnostics({})).toBeNull()
    expect(parseAnalysisDiagnostics([{ ...diagnostic, line: 0 }])).toBeNull()
    expect(parseAnalysisDiagnostics([{ ...diagnostic, severity: 'info' }])).toBeNull()
    expect(parseAnalysisDiagnostics([{ ...diagnostic, extra: 1 }])).toBeNull()
    expect(parseAnalysisDiagnostics([{ ...diagnostic, message: 'x'.repeat(2001) }])).toBeNull()
    expect(parseAnalysisDiagnostics(Array(101).fill(diagnostic))).toBeNull()
  })
})

describe('parseAnalysisCompletions', () => {
  it('accepts well-formed items', () => {
    expect(parseAnalysisCompletions([completion, { label: 'var', kind: 'keyword', detail: '' }])).toHaveLength(2)
  })
  it('rejects malformed replies', () => {
    expect(parseAnalysisCompletions('[]')).toBeNull()
    expect(parseAnalysisCompletions([{ ...completion, kind: 'snippet' }])).toBeNull()
    expect(parseAnalysisCompletions([{ ...completion, label: '' }])).toBeNull()
    expect(parseAnalysisCompletions([{ label: 'x', kind: 'method' }])).toBeNull()
  })
})
