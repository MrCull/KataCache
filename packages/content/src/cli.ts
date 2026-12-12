#!/usr/bin/env node
/**
 *   npm run content:build                 validate all challenges and write the web app's content
 *   npm run challenge:check               validate and run every reference solution
 *   npm run challenge:check -- --id pair-sum
 */
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { buildContent } from './build.ts'
import { checkChallenge, type CheckLine } from './check.ts'
import { loadAll } from './load.ts'

const repo = resolve(import.meta.dirname, '../../..')
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    id: { type: 'string' },
    out: { type: 'string', default: resolve(repo, 'apps/web/public/content') },
    root: { type: 'string', default: resolve(repo, 'challenges') },
  },
})
const command = positionals[0]

const { challenges, problems } = await loadAll(values.root)
for (const p of problems) console.error(`✗ ${p.file} ${p.path} ${p.message}`)

if (command === 'build') {
  if (problems.length) {
    console.error(`\n${problems.length} problem(s); content not built.`)
    process.exit(1)
  }
  const index = await buildContent(challenges, values.out)
  console.log(`Built ${index.challenges.length} challenge(s) into ${values.out}`)
} else if (command === 'check') {
  const selected = values.id ? challenges.filter((c) => c.meta.id === values.id) : challenges
  if (values.id && selected.length === 0 && !problems.length) {
    console.error(`No challenge with id "${values.id}".`)
    process.exit(1)
  }
  const lines: CheckLine[] = []
  for (const c of selected) lines.push(...(await checkChallenge(c)))
  const mark = { ok: '✓', error: '✗', skip: '–' } as const
  for (const line of lines) (line.level === 'error' ? console.error : console.log)(`${mark[line.level]} ${line.message}`)
  const errors = problems.length + lines.filter((l) => l.level === 'error').length
  console.log(`\n${selected.length} challenge(s) checked, ${errors} error(s).`)
  if (errors) process.exit(1)
} else {
  console.error('Usage: cli.ts <build|check> [--id <challenge>]')
  process.exit(2)
}
