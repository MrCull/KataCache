import type { Language } from '@practice/judge'

export const introId = 'biggest-value'
/** The introduction is an algorithm challenge, so SQL (query labs only) has no lesson. */
export type IntroLanguage = Exclude<Language, 'sql'>
export const expressions: Record<IntroLanguage, readonly [string, string]> = {
  javascript: ['Math.min(...numbers)', 'Math.max(...numbers)'],
  typescript: ['Math.min(...numbers)', 'Math.max(...numbers)'],
  python: ['min(numbers)', 'max(numbers)'],
  csharp: ['numbers.Min()', 'numbers.Max()'],
  java: ['Arrays.stream(numbers).min().getAsInt()', 'Arrays.stream(numbers).max().getAsInt()'],
}

export function example(language: IntroLanguage, choice: 0 | 1, plain = false) {
  if (language === 'python') return 'def biggest_value(numbers: list[int]) -> int:\n    return ' + expressions.python[choice] + '\n'
  const body = 'return ' + expressions[language][choice] + ';'
  if (language === 'java') return 'import java.util.*;\n\nclass Solution {\n    public int biggestValue(int[] numbers) {\n        ' + body + '\n    }\n}\n'
  if (language === 'csharp') return 'using System.Linq;\n\npublic int BiggestValue(int[] numbers)\n{\n    ' + body + '\n}'
  const signature = language === 'typescript' && !plain ? '(numbers: number[]): number' : '(numbers)'
  return 'export function biggestValue' + signature + ' {\n  ' + body + '\n}'
}

// A single navigation can start a lesson. URLs, history and reloads never run code.
type Lesson = { language: IntroLanguage; choice?: 0 | 1; replay: boolean }
let pending: Lesson | undefined
export function startLesson(lesson: Lesson) {
  pending = lesson
}

export const introLanguages = (order: readonly Language[]) => order.filter((l): l is IntroLanguage => l in expressions)

export function takeLesson(id: string, language: string) {
  const lesson = pending
  pending = undefined
  return id === introId && lesson?.language === language ? lesson : undefined
}
