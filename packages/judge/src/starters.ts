import type { ChallengeMeta, Language } from './challenge.ts'
import { classStarter } from './classes.ts'
import { queryModel } from './query.ts'
import { csType, parseType, tsType, type ValueType } from './types.ts'


export function pascal(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

/** Add a style here and give each language that supports it a label below. */
export type FunctionStyle = 'standard' | 'arrow'

export interface StyleOption {
  style: FunctionStyle
  label: string
  /** One line for a tooltip or screen reader. */
  description: string
}

/** The styles each language offers, default first. A language with one style shows no toggle. */
export const FUNCTION_STYLES: Record<Language, readonly StyleOption[]> = {
  javascript: [
    { style: 'standard', label: 'function', description: 'A function declaration: export function name(…) { … }' },
    { style: 'arrow', label: '=> arrow', description: 'An arrow function: export const name = (…) => { … }' },
  ],
  typescript: [
    { style: 'standard', label: 'function', description: 'A function declaration: export function name(…) { … }' },
    { style: 'arrow', label: '=> arrow', description: 'An arrow function: export const name = (…) => { … }' },
  ],
  csharp: [
    { style: 'standard', label: 'method', description: 'A method with a block body: public T Name(…) { … }' },
    { style: 'arrow', label: '=> lambda', description: 'An expression-bodied method: public T Name(…) => …;' },
  ],
}

export function defaultStyle(language: Language): FunctionStyle {
  return FUNCTION_STYLES[language][0]!.style
}

export function supportsStyle(language: Language, style: unknown): style is FunctionStyle {
  return FUNCTION_STYLES[language].some((o) => o.style === style)
}

const t = (text: string) => parseType(text) as ValueType
export const TODO = '// Your code here'
export const CS_TODO = `throw new NotImplementedException(); ${TODO}`

/** Starter code for one language in one style, generated from the signature. */
export function starterFor(meta: ChallengeMeta, language: Language, style: FunctionStyle = defaultStyle(language)): string {
  if (meta.entry.kind === 'query') {
    // Query labs are C# only (validateMeta enforces it), so every language gets the C# starter.
    // LINQ's IQueryable operators live in System.Linq.
    const { name, model, returns } = meta.entry
    const header = `using System;\nusing System.Linq;\n\npublic IQueryable<${returns}> ${pascal(name)}(${queryModel(model).context} db)`
    return style === 'arrow' ? `${header} =>\n    ${CS_TODO}\n` : `${header}\n{\n    ${TODO}\n}\n`
  }
  // A class has no function style: it's the same starter either way.
  if (meta.entry.kind === 'class') return classStarter(meta.entry, language)
  const { name, parameters, returns } = meta.entry
  if (language === 'csharp') {
    const header = `using System;\n\npublic ${csType(t(returns))} ${pascal(name)}(${parameters.map((p) => `${csType(t(p.type))} ${p.name}`).join(', ')})`
    return style === 'arrow' ? `${header} =>\n    ${CS_TODO}\n` : `${header}\n{\n    ${TODO}\n}\n`
  }
  const params =
    language === 'typescript'
      ? parameters.map((p) => `${p.name}: ${tsType(t(p.type))}`).join(', ')
      : parameters.map((p) => p.name).join(', ')
  const ret = language === 'typescript' ? `: ${tsType(t(returns))}` : ''
  const jsdoc =
    language === 'javascript'
      ? [
          '/**',
          ...parameters.map((p) => ` * @param {${tsType(t(p.type))}} ${p.name}`),
          ` * @returns {${tsType(t(returns))}}`,
          ' */',
          '',
        ].join('\n')
      : ''
  const body = `{\n  ${TODO}\n}\n`
  return style === 'arrow'
    ? `${jsdoc}export const ${name} = (${params})${ret} => ${body}`
    : `${jsdoc}export function ${name}(${params})${ret} ${body}`
}

/** Starter code in each language's default style, generated from the signature, so authors write none by default. */
export function starters(meta: ChallengeMeta): Record<Language, string> {
  return {
    javascript: starterFor(meta, 'javascript'),
    typescript: starterFor(meta, 'typescript'),
    csharp: starterFor(meta, 'csharp'),
  }
}
