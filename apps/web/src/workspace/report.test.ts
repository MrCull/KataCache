import { describe, expect, it } from 'vitest'
import type { CaseVerdict } from '@practice/judge'
import { firstFailing, reportBody, reportUrl, type ReportInput } from './report.ts'

const passed: CaseVerdict = { caseId: 'example-1', verdict: 'passed', args: [[1, 2], 3], expected: [0, 1], actual: [0, 1], stdout: '', durationMs: 1 }
const wrong: CaseVerdict = { caseId: 'negatives', verdict: 'wrong-answer', args: [[-1, -2], -3], expected: [0, 1], actual: [], stdout: '', durationMs: 1 }

const base: ReportInput = { challengeId: 'pair-sum', title: 'Pair sum', revision: 2, language: 'javascript', build: 'abc1234', failing: null }

describe('report a problem', () => {
  it('finds the first case that did not pass', () => {
    expect(firstFailing([passed, wrong])).toBe(wrong)
    expect(firstFailing([passed])).toBeNull()
  })

  it('names the challenge, revision, language and failing case, without code', () => {
    const body = reportBody({ ...base, failing: wrong })
    expect(body).toContain('`pair-sum`, revision 2')
    expect(body).toContain('Language: javascript')
    expect(body).toContain('Build: abc1234')
    expect(body).toContain('`negatives` (wrong-answer)')
    expect(body).toContain('Arguments: `[[-1,-2],-3]`')
    expect(body).toContain('Got: `[]`')
    expect(body).not.toContain('My code')
  })

  it('says when no case failed', () => {
    expect(reportBody(base)).toContain('Failing case: none in the last run')
  })

  it('includes code only when given, in a fence the code cannot close', () => {
    const body = reportBody({ ...base, code: 'const s = ```hi```' })
    expect(body).toContain('**My code**')
    expect(body).toContain('````javascript\nconst s = ```hi```\n````')
  })

  it('cuts long code and values so the link stays usable', () => {
    const url = reportUrl({ ...base, failing: { ...wrong, args: [Array(5000).fill(1)] }, code: 'x'.repeat(20_000) })
    expect(url.length).toBeLessThan(8000)
    expect(new URL(url).searchParams.get('body')).toContain('(cut, 20000 characters in all)')
  })

  it('opens a new issue on the project with a title', () => {
    const url = new URL(reportUrl(base))
    expect(url.origin + url.pathname).toBe('https://github.com/MrCull/KataCache/issues/new')
    expect(url.searchParams.get('title')).toBe('Problem with "Pair sum" (javascript)')
  })
})
