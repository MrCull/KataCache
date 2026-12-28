import type { ChallengeMeta } from './challenge.ts'

export const snakeCase = (name: string) => name.replace(/[A-Z]/g, c => '_' + c.toLowerCase())

function annotation(type: string): string {
  if (type.endsWith('[]')) return 'list[' + annotation(type.slice(0, -2)) + ']'
  if (type.startsWith('list<')) return 'ListNode | None'
  if (type.startsWith('tree<')) return 'TreeNode | None'
  return ({ boolean: 'bool', string: 'str', void: 'None' } as Record<string, string>)[type] ?? 'int'
}

function stub(name: string, parameters: { name: string; type: string }[], returns: string, method = false) {
  const args = parameters.map(p => snakeCase(p.name) + ': ' + annotation(p.type))
  if (method) args.unshift('self')
  const hint = annotation(returns)
  const blank = hint === 'int' ? '0' : hint === 'str' ? '""' : hint === 'bool' ? 'False' : hint.startsWith('list[') ? '[]' : 'None'
  const pad = method ? '    ' : ''
  return pad + 'def ' + snakeCase(name) + '(' + args.join(', ') + ') -> ' + hint + ':\n' +
    pad + '    # Your code here\n' + pad + '    ' + (returns === 'void' ? 'pass' : 'return ' + blank) + '\n'
}

export function pythonStarter(entry: ChallengeMeta['entry']) {
  if (entry.kind !== 'function' && entry.kind !== 'class') throw new Error('Python is for algorithms')
  if (entry.kind === 'function') return stub(entry.name, entry.parameters, entry.returns)
  return 'class ' + entry.name + ':\n' + [stub('__init__', entry.constructor, 'void', true),
    ...entry.methods.map(m => stub(m.name, m.parameters, m.returns, true))].join('\n')
}
