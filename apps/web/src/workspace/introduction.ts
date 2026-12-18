import type { Language } from '@practice/judge'

/**
 * The tutorial's first challenge in each language: Add up two numbers, or for
 * SQL (query labs only) List every customer. Each lesson asks which of two
 * answers is right; the first (A) runs and fails the tests, the second (B) solves it.
 */
type Lesson = {
  id: string
  title: string
  question: string
  sample: string
  /** The keyword each answer starts with, then the rest of the answer, as shown in the dialog. */
  keyword: string
  answers: readonly [string, string]
}

const addUp = (end: string): Lesson => ({
  id: 'add-up-two-numbers',
  title: 'Add up two numbers',
  question: 'Which returns their sum?',
  sample: '3, 4 → 7',
  keyword: 'return',
  answers: ['a - b' + end, 'a + b' + end],
})

export const lessons: Record<Language, Lesson> = {
  javascript: addUp(';'),
  typescript: addUp(';'),
  python: addUp(''),
  sql: {
    id: 'list-every-customer',
    title: 'List every customer',
    question: 'Which lists every customer, by ID?',
    sample: 'Customers → (1, Zoe), (2, Ada), (3, Cal)',
    keyword: 'SELECT',
    answers: ['Id, Name FROM Products ORDER BY Id;', 'Id, Name FROM Customers ORDER BY Id;'],
  },
  csharp: addUp(';'),
  java: addUp(';'),
}

/** The ids of every tutorial challenge. */
export const introIds: ReadonlySet<string> = new Set(Object.values(lessons).map((l) => l.id))

/** The full code of an answer, as the editor shows it. */
export function example(language: Language, choice: 0 | 1, plain = false) {
  const body = lessons[language].answers[choice]
  if (language === 'sql') return 'SELECT ' + body.replace(' FROM', '\nFROM').replace(' ORDER BY', '\nORDER BY') + '\n'
  const line = 'return ' + body
  if (language === 'python') return 'def sum_two(a: int, b: int) -> int:\n    ' + line + '\n'
  if (language === 'java') return 'import java.util.*;\n\nclass Solution {\n    public int sumTwo(int a, int b) {\n        ' + line + '\n    }\n}\n'
  if (language === 'csharp') return 'using System;\n\npublic int SumTwo(int a, int b)\n{\n    ' + line + '\n}'
  const signature = language === 'typescript' && !plain ? '(a: number, b: number): number' : '(a, b)'
  return 'export function sumTwo' + signature + ' {\n  ' + line + '\n}'
}

// A single navigation can start a lesson. URLs, history and reloads never run code.
type Start = { language: Language; choice?: 0 | 1; replay: boolean }
let pending: Start | undefined
export function startLesson(lesson: Start) {
  pending = lesson
}

export function takeLesson(id: string, language: string) {
  const lesson = pending
  pending = undefined
  return lesson?.language === language && lessons[lesson.language].id === id ? lesson : undefined
}
