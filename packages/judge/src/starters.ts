import type { ChallengeMeta } from './challenge.ts'
import { csType, parseType, tsType, type ValueType } from './types.ts'

const t = (text: string) => parseType(text) as ValueType

export function pascal(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

/** Starter code generated from the signature, so authors write none by default. */
export function starters(meta: ChallengeMeta): { javascript: string; typescript: string; csharp: string } {
  const { name, parameters, returns } = meta.entry
  const jsdoc = [
    '/**',
    ...parameters.map((p) => ` * @param {${tsType(t(p.type))}} ${p.name}`),
    ` * @returns {${tsType(t(returns))}}`,
    ' */',
  ].join('\n')
  const jsParams = parameters.map((p) => p.name).join(', ')
  const tsParams = parameters.map((p) => `${p.name}: ${tsType(t(p.type))}`).join(', ')
  const csParams = parameters.map((p) => `${csType(t(p.type))} ${p.name}`).join(', ')
  return {
    javascript: `${jsdoc}\nexport function ${name}(${jsParams}) {\n  // Your code here\n}\n`,
    typescript: `export function ${name}(${tsParams}): ${tsType(t(returns))} {\n  // Your code here\n}\n`,
    csharp: `using System;\n\npublic ${csType(t(returns))} ${pascal(name)}(${csParams})\n{\n    // Your code here\n}\n`,
  }
}
