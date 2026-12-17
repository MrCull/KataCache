import type { CaseVerdict, Language } from '@practice/judge'
import { siteConfig } from '../config.ts'

/** Where "Report a problem" files issues. */
export const ISSUES_URL = `${siteConfig.repoUrl}/issues/new`

/** GitHub drops very long prefilled URLs, so values and code are cut to fit. */
const VALUE_LIMIT = 400
const CODE_LIMIT = 4000

export type ReportInput = {
  challengeId: string
  title: string
  revision: number
  language: Language
  build: string
  /** The first case that didn't pass in the visible results, if any. */
  failing: CaseVerdict | null
  /** Only when the learner chose to include it. */
  code?: string
}

function cut(text: string, limit: number): string {
  return text.length > limit ? `${text.slice(0, limit)}… (cut, ${text.length} characters in all)` : text
}

function show(value: unknown): string {
  return cut(JSON.stringify(value) ?? String(value), VALUE_LIMIT)
}

/** A fence longer than any backtick run in the text, so learner code can't close it early. */
function fence(text: string): string {
  const longest = Math.max(2, ...Array.from(text.matchAll(/`+/g), (m) => m[0].length))
  return '`'.repeat(longest + 1)
}

/** The first case that didn't pass, in the order the results list them. */
export function firstFailing(cases: readonly CaseVerdict[]): CaseVerdict | null {
  return cases.find((c) => c.verdict !== 'passed') ?? null
}

/** The body of the issue, in Markdown. Includes code only when given. */
export function reportBody(r: ReportInput): string {
  const lines = [
    '**What went wrong?**',
    '',
    '<!-- Describe the problem here: a wrong test, a confusing statement, a bug in the site… -->',
    '',
    '**Details** (filled in by the site)',
    '',
    `- Challenge: \`${r.challengeId}\`, revision ${r.revision}`,
    `- Language: ${r.language}`,
    `- Build: ${r.build}`,
  ]
  if (r.failing) {
    const f = r.failing
    lines.push(`- Failing case: \`${f.caseId}\` (${f.verdict})`)
    lines.push(`  - Arguments: \`${show(f.args)}\``)
    lines.push(`  - Expected: \`${show(f.expected)}\``)
    if ('actual' in f) lines.push(`  - Got: \`${show(f.actual)}\``)
    if (f.detail) lines.push(`  - Detail: ${cut(f.detail.replace(/\s+/g, ' '), VALUE_LIMIT)}`)
  } else {
    lines.push('- Failing case: none in the last run')
  }
  if (r.code !== undefined) {
    const code = cut(r.code, CODE_LIMIT)
    const f = fence(code)
    lines.push('', '**My code**', '', `${f}${r.language}`, code, f)
  }
  return lines.join('\n')
}

/** A link that opens a new GitHub issue with the title and body filled in. */
export function reportUrl(r: ReportInput): string {
  const params = new URLSearchParams({ title: `Problem with "${r.title}" (${r.language})`, body: reportBody(r) })
  return `${ISSUES_URL}?${params.toString()}`
}
