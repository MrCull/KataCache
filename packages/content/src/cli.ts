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
import { runCSharpReferences } from './csharp.ts'
import { scaffold } from './scaffold.ts'

const repo = resolve(import.meta.dirname, '../../..')
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    id: { type: 'string' },
    out: { type: 'string', default: resolve(repo, 'apps/web/public/content') },
    root: { type: 'string', default: resolve(repo, 'challenges') },
    title: { type: 'string' },
    signature: { type: 'string' },
    track: { type: 'string' },
    difficulty: { type: 'string' },
  },
})
const command = positionals[0]

if (command === 'new') {
  const id = positionals[1]
  if (!id || !values.title || !values.signature) {
    console.error('Usage: npm run challenge:new -- <id> --title "Title" --signature "name(param: type): type" [--difficulty tutorial|basics|easy|medium|hard|boss]')
    process.exit(2)
  }
  try {
    const dir = await scaffold(values.root, {
      id,
      title: values.title,
      signature: values.signature,
      ...(values.track ? { track: values.track } : {}),
      ...(values.difficulty ? { difficulty: values.difficulty } : {}),
    })
    console.log(`Created ${dir}. Replace every TODO, then run: npm run challenge:check -- --id ${id}`)
    process.exit(0)
  } catch (e) {
    console.error(`✗ ${(e as Error).message}`)
    process.exit(1)
  }
}

const { challenges, paths, problems } = await loadAll(values.root)
for (const p of problems) console.error(`✗ ${p.file} ${p.path} ${p.message}`)

if (command === 'build') {
  if (problems.length) {
    console.error(`\n${problems.length} problem(s); content not built.`)
    process.exit(1)
  }
  const index = await buildContent(challenges, paths, values.out)
  console.log(`Built ${index.challenges.length} challenge(s) and ${index.paths.length} path(s) into ${values.out}`)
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
} else if (command === 'check-csharp') {
  // Needs the .NET SDK (installed on CI runners). Builds every C# reference and runs all cases.
  const selected = values.id ? challenges.filter((c) => c.meta.id === values.id) : challenges
  const outcome = runCSharpReferences(selected)
  if (!outcome.ok) {
    console.error(`✗ C# references did not build or run:\n${outcome.error}`)
    process.exit(1)
  }
  let errors = problems.length
  for (const [id, result] of outcome.results) {
    if (result.score === 100) console.log(`✓ ${id}: C# reference passes ${result.passed}/${result.total}`)
    else {
      errors++
      const failures = result.cases
        .filter((c) => c.verdict !== 'passed')
        .slice(0, 3)
        .map((c) => `"${c.caseId}": ${c.verdict}${c.actual !== undefined ? ` (expected ${JSON.stringify(c.expected)}, got ${JSON.stringify(c.actual)})` : ''}${c.detail ? ` – ${c.detail.split('\n')[0]}` : ''}`)
      console.error(`✗ ${id}: C# reference fails ${result.total - result.passed}/${result.total} – ${failures.join('; ')}`)
    }
  }
  for (const [id, checks] of outcome.checks) {
    for (const { file, kind, result } of checks) {
      const failed = result.cases.filter((c) => c.verdict !== 'passed').map((c) => c.caseId)
      if (kind === 'wrong' && failed.length === 0) {
        errors++
        console.error(`✗ ${id}: ${file} passes every case, so the tests miss that mistake`)
      } else if (kind === 'wrong') console.log(`✓ ${id}: ${file} is caught by ${failed.join(', ')}`)
      else if (failed.length) {
        errors++
        const first = result.cases.find((c) => c.verdict !== 'passed')!
        console.error(`✗ ${id}: ${file} should pass but fails "${first.caseId}": ${first.verdict}${first.detail ? ` – ${first.detail.split('\n')[0]}` : ''}`)
      } else console.log(`✓ ${id}: ${file} passes ${result.passed}/${result.total}`)
    }
  }
  console.log(`\n${outcome.results.size} C# reference(s) checked, ${errors} error(s).`)
  if (errors) process.exit(1)
} else {
  console.error('Usage: cli.ts <build|check|check-csharp> [--id <challenge>]')
  process.exit(2)
}
