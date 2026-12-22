/**
 * Java suggestions for Monaco, worked out in the page from the class library
 * learners' code is compiled against (docs/decisions/2026-12-22-java-completion.md).
 */
import api from 'virtual:java-api'
import { JavaLibrary } from './java/api.ts'
import { completeJava, type JavaSuggestionKind } from './java/complete.ts'
import type { monaco as Monaco } from './monaco.ts'

const KINDS: Record<JavaSuggestionKind, keyof typeof Monaco.languages.CompletionItemKind> = {
  method: 'Method',
  field: 'Field',
  enumMember: 'EnumMember',
  variable: 'Variable',
  class: 'Class',
  interface: 'Interface',
  enum: 'Enum',
  keyword: 'Keyword',
}

let registered = false

/** Turns suggestions on for every Java editor. Safe to call again. */
export function registerJava(monaco: typeof Monaco) {
  if (registered) return
  registered = true
  const library = new JavaLibrary(api)
  monaco.languages.registerCompletionItemProvider('java', {
    triggerCharacters: ['.', ':'],
    provideCompletionItems(model, position, context) {
      const offset = model.getOffsetAt(position)
      const text = model.getValue()
      // A single `:` (a for-each, a ternary) isn't a request for suggestions, only `::` is.
      if (context.triggerCharacter === ':' && text.slice(offset - 2, offset) !== '::') return { suggestions: [] }
      const word = model.getWordUntilPosition(position)
      const range = new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn)
      // As in the other languages, a dot or Space takes the highlighted member.
      const isMember = text[model.getOffsetAt({ lineNumber: position.lineNumber, column: word.startColumn }) - 1] === '.'
      return {
        suggestions: completeJava(text, offset, library).map((s) => ({
          label: s.label,
          kind: monaco.languages.CompletionItemKind[KINDS[s.kind]],
          detail: s.detail,
          insertText: s.label,
          commitCharacters: isMember ? ['.', ' '] : [],
          sortText: `${s.rank}${s.label}`,
          range,
        })),
      }
    },
  })
}
