#!/usr/bin/env node
/**
 * Publishes the C# runner (.NET WebAssembly + Roslyn) and copies it, plus the
 * .NET reference assemblies learner code compiles against, into the runner's
 * public folder (apps/runner/public/dotnet). Needs the .NET 11 SDK: CI has it;
 * without it this prints a notice and the runner builds without C#.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const repo = resolve(import.meta.dirname, '..')
const project = join(repo, 'src/dotnet/CSharpRunner')
const out = join(repo, 'apps/runner/public/dotnet')

const probe = spawnSync('dotnet', ['--version'], { encoding: 'utf8' })
if (probe.error || probe.status !== 0) {
  console.log('::notice::.NET SDK not found; building the runner without C#.')
  process.exit(0)
}

execFileSync('dotnet', ['list', project, 'package'], { stdio: 'inherit' })
execFileSync('dotnet', ['publish', project, '-c', 'Release', '-nologo', '-o', join(project, 'bin/publish')], { stdio: 'inherit' })
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
cpSync(join(project, 'bin/publish/wwwroot/_framework'), join(out, '_framework'), { recursive: true })

// Reference assemblies: the newest net11.0 reference pack shipped with the SDK.
const sdkRoot = dirname(execFileSync('dotnet', ['--list-sdks'], { encoding: 'utf8' }).trim().split('\n').at(-1).match(/\[(.*)\]/)[1])
const packs = join(sdkRoot, 'packs/Microsoft.NETCore.App.Ref')
const version = readdirSync(packs).filter((v) => v.startsWith('11.')).sort().at(-1)
const refDir = join(packs, version, 'ref/net11.0')
if (!existsSync(refDir)) throw new Error(`Reference pack not found at ${refDir}`)
const refs = readdirSync(refDir).filter((f) => f.endsWith('.dll'))
mkdirSync(join(out, 'refs'), { recursive: true })
for (const f of refs) cpSync(join(refDir, f), join(out, 'refs', f))
writeFileSync(join(out, 'refs', 'refs.json'), JSON.stringify(refs))
console.log(`C# runner: ${refs.length} reference assemblies from ${refDir}`)
