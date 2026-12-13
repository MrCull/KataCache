#!/usr/bin/env node
/**
 * Publishes the two .NET WebAssembly + Roslyn builds and copies each, plus the
 * .NET reference assemblies learner code compiles against, into a public folder:
 * - CSharpRunner → apps/runner/public/dotnet (compiles and runs, on the runner site)
 * - CSharpAnalysis → apps/web/public/dotnet (diagnostics and completion, on the app site; never runs code)
 * Needs the .NET 11 SDK: CI has it; without it this prints a notice and the
 * sites build without C#.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const repo = resolve(import.meta.dirname, '..')
const builds = [
  { project: join(repo, 'src/dotnet/CSharpRunner'), out: join(repo, 'apps/runner/public/dotnet') },
  { project: join(repo, 'src/dotnet/CSharpAnalysis'), out: join(repo, 'apps/web/public/dotnet') },
]

const probe = spawnSync('dotnet', ['--version'], { encoding: 'utf8' })
if (probe.error || probe.status !== 0) {
  console.log('::notice::.NET SDK not found; building the runner without C#.')
  process.exit(0)
}

for (const { project, out } of builds) {
  execFileSync('dotnet', ['list', project, 'package'], { stdio: 'inherit' })
  execFileSync('dotnet', ['publish', project, '-c', 'Release', '-nologo', '-o', join(project, 'bin/publish')], { stdio: 'inherit' })
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  cpSync(join(project, 'bin/publish/wwwroot/_framework'), join(out, '_framework'), { recursive: true })
}

// Reference assemblies: the newest net11.0 reference pack shipped with the SDK.
const sdkRoot = dirname(execFileSync('dotnet', ['--list-sdks'], { encoding: 'utf8' }).trim().split('\n').at(-1).match(/\[(.*)\]/)[1])
const packs = join(sdkRoot, 'packs/Microsoft.NETCore.App.Ref')
const version = readdirSync(packs).filter((v) => v.startsWith('11.')).sort().at(-1)
const refDir = join(packs, version, 'ref/net11.0')
if (!existsSync(refDir)) throw new Error(`Reference pack not found at ${refDir}`)
const refs = readdirSync(refDir).filter((f) => f.endsWith('.dll'))
for (const { out } of builds) {
  mkdirSync(join(out, 'refs'), { recursive: true })
  for (const f of refs) cpSync(join(refDir, f), join(out, 'refs', f))
  writeFileSync(join(out, 'refs', 'refs.json'), JSON.stringify(refs))
}
console.log(`C#: ${refs.length} reference assemblies from ${refDir}`)
