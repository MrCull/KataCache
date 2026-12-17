import type { Language } from '@practice/judge'

export const introId = 'biggest-value'
export const expressions: Record<Language, readonly [string, string]> = {
  javascript: ['Math.min(...numbers)', 'Math.max(...numbers)'],
  typescript: ['Math.min(...numbers)', 'Math.max(...numbers)'],
  csharp: ['numbers.Min()', 'numbers.Max()'],
}

export function example(language: Language, choice: 0 | 1, plain = false) {
  const body = 'return ' + expressions[language][choice] + ';'
  if (language === 'csharp') return 'using System.Linq;\n\npublic int BiggestValue(int[] numbers)\n{\n    ' + body + '\n}'
  const signature = language === 'typescript' && !plain ? '(numbers: number[]): number' : '(numbers)'
  return 'export function biggestValue' + signature + ' {\n  ' + body + '\n}'
}

// A single navigation can start a lesson. URLs, history and reloads never run code.
type Lesson = { language: Language; choice?: 0 | 1; replay: boolean }
let pending: Lesson | undefined
export function startLesson(lesson: Lesson) {
  pending = lesson
}

export function takeLesson(id: string, language: string) {
  const lesson = pending
  pending = undefined
  return id === introId && lesson?.language === language ? lesson : undefined
}
