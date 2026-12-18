/**
 * The open-source licences page's data (docs/decisions/2026-12-17-sql-python-java.md).
 * Lists every npm package whose code reaches a learner's browser, and writes:
 *   - licences.json: one entry per package, for the /licences page;
 *   - licences.txt: every package's licence and notice files, in full.
 * The web app's packages come from its bundle, so build-only tools are left out.
 * The runner is a separate build, so its packages come from its dependencies;
 * Lucide's icons are copied into the content. The .NET runtime the runner
 * downloads isn't an npm package, so it is listed by hand, as are the projects
 * inside the Java compiler (@browserrun/java), so the page links their source.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, sep } from 'node:path'
import type { Plugin } from 'vite'
import type { LicenceEntry, LicenceGroup } from '../apps/web/src/content/licences.ts'

const repo = join(import.meta.dirname, '..')

/** Packages walked through their `dependencies`, and which part of the site they are. */
const ROOTS: { dir: string; group: LicenceGroup }[] = [
  { dir: join(repo, 'apps/runner'), group: 'runs-code' },
  { dir: join(repo, 'node_modules/lucide'), group: 'site' },
]

/** The runner's .NET build (src/dotnet), downloaded on a learner's first C# run. Not on npm, so listed here. */
const DOTNET: LicenceEntry[] = [
  { name: '.NET runtime (WebAssembly)', version: '11', licence: 'MIT', url: 'https://github.com/dotnet/runtime', group: 'runs-code' },
  { name: 'Roslyn (Microsoft.CodeAnalysis.CSharp)', version: '5.12.0', licence: 'MIT', url: 'https://github.com/dotnet/roslyn', group: 'runs-code' },
  { name: 'Entity Framework Core (Microsoft.EntityFrameworkCore.Sqlite)', version: '11.0.1', licence: 'MIT', url: 'https://github.com/dotnet/efcore', group: 'runs-code' },
  { name: 'SQLitePCLRaw', version: '', licence: 'Apache-2.0', url: 'https://github.com/ericsink/SQLitePCL.raw', group: 'runs-code' },
  { name: 'SQLite', version: '', licence: 'Public domain', url: 'https://sqlite.org/copyright.html', group: 'runs-code' },
]

/**
 * What @browserrun/java's compiler is built from. javac is GPL-2.0 with the Classpath
 * exception, so its entry links the source at the exact OpenJDK revision teavm-javac
 * pins (`jdk.revision` in its gradle.properties) and carries the licence in full
 * (docs/decisions/2026-12-18-java.md).
 */
export const JDK_REVISION = '6c48f4ed707bf0b15f9b6098de30db8aae6fa40f'
const JAVA: (LicenceEntry & { textFile?: string })[] = [
  { name: 'OpenJDK javac and class library (source)', version: JDK_REVISION.slice(0, 12), licence: 'GPL-2.0-only WITH Classpath-exception-2.0', url: `https://github.com/openjdk/jdk/tree/${JDK_REVISION}`, group: 'runs-code', textFile: 'openjdk.txt' },
  { name: 'teavm-javac', version: '', licence: 'Apache-2.0', url: 'https://github.com/konsoletyper/teavm-javac', group: 'runs-code' },
  { name: 'TeaVM', version: '', licence: 'Apache-2.0', url: 'https://github.com/konsoletyper/teavm', group: 'runs-code' },
]

const NOTICE_FILE = /^(licen[cs]e|copying|notice|thirdpartynotices)(\.(md|txt))?$/i

type Found = LicenceEntry & { texts: { file: string; text: string }[] }

function packageDir(name: string, from: string): string | null {
  for (let dir = from; ; dir = dirname(dir)) {
    const candidate = join(dir, 'node_modules', name)
    if (existsSync(join(candidate, 'package.json'))) return candidate
    if (dir === dirname(dir)) return null
  }
}

function url(manifest: Record<string, unknown>, name: string): string {
  const repository = manifest.repository
  const raw = typeof repository === 'string' ? repository : (repository as { url?: string } | undefined)?.url
  const cleaned = raw?.replace(/^git\+/, '').replace(/\.git$/, '').replace(/^git:\/\//, 'https://').replace(/^github:/, 'https://github.com/')
  if (cleaned?.startsWith('https://')) return cleaned
  return typeof manifest.homepage === 'string' ? manifest.homepage : `https://www.npmjs.com/package/${name}`
}

/** The package directory a bundled module comes from, or null for our own code. */
export function packageOf(moduleId: string): string | null {
  const path = moduleId.replace(/^\0/, '').split('?')[0]!
  const at = path.lastIndexOf(`${sep}node_modules${sep}`)
  if (at < 0) return null
  const parts = path.slice(at + 14).split(sep)
  return path.slice(0, at + 14) + parts.slice(0, parts[0]!.startsWith('@') ? 2 : 1).join(sep)
}

/** The packages in `dirs` and, for the roots, everything they depend on (not dev dependencies), with their licence files. */
export function collectLicences(bundled: Iterable<string>): Found[] {
  const found = new Map<string, Found>()
  const add = (dir: string, group: LicenceGroup, walk: boolean) => {
    const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as Record<string, unknown>
    const name = manifest.name as string
    const key = `${name}@${manifest.version as string}`
    if (found.has(key)) return
    if (!name.startsWith('@practice/')) {
      const texts = readdirSync(dir)
        .filter((f) => NOTICE_FILE.test(f))
        .sort()
        .map((file) => ({ file, text: readFileSync(join(dir, file), 'utf8').trim() }))
      if (name === 'pyodide') texts.push({ file: 'LICENSE', text: readFileSync(join(repo, 'scripts/licences/pyodide.txt'), 'utf8') })
      const licence = typeof manifest.license === 'string' ? manifest.license : 'See licence text'
      found.set(key, { name, version: manifest.version as string, licence, url: url(manifest, name), group, texts })
    }
    if (!walk) return
    for (const dep of Object.keys((manifest.dependencies as Record<string, string> | undefined) ?? {})) {
      const depDir = packageDir(dep, dir)
      if (depDir) add(depDir, group, true)
    }
  }
  // The code runner first, so a package both parts use is listed with it.
  for (const { dir, group } of ROOTS) add(dir, group, true)
  for (const dir of bundled) add(dir, 'site', false)
  const java = JAVA.map(({ textFile, ...d }) => ({ ...d, texts: textFile ? [{ file: 'LICENSE', text: readFileSync(join(repo, 'scripts/licences', textFile), 'utf8').trim() }] : [] }))
  return [...found.values(), ...DOTNET.map((d) => ({ ...d, texts: [] })), ...java].sort((a, b) => a.name.localeCompare(b.name))
}

export function licenceFiles(bundled: Iterable<string>): { json: string; text: string } {
  const all = collectLicences(bundled)
  const entries: LicenceEntry[] = all.map(({ texts: _texts, ...entry }) => entry)
  const text = all
    .map((p) => {
      const head = `${p.name}${p.version ? ` ${p.version}` : ''} (${p.licence})\n${p.url}`
      const body = p.texts.length ? p.texts.map((t) => `--- ${t.file}\n\n${t.text}`).join('\n\n') : `See ${p.url} for the licence.`
      return `${'='.repeat(78)}\n${head}\n${'='.repeat(78)}\n\n${body}\n`
    })
    .join('\n')
  return { json: JSON.stringify(entries), text: `Open-source software in KataCache\n\n${text}` }
}

/** Emits licences.json and licences.txt with the web app's build, from the packages in its bundle. */
export function licencesPlugin(): Plugin {
  return {
    name: 'licences',
    apply: 'build',
    generateBundle(_options, bundle) {
      const bundled = new Set<string>()
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue
        for (const id of Object.keys(chunk.modules)) {
          const dir = packageOf(id)
          if (dir && existsSync(join(dir, 'package.json'))) bundled.add(dir)
        }
      }
      const { json, text } = licenceFiles(bundled)
      this.emitFile({ type: 'asset', fileName: 'licences.json', source: json })
      this.emitFile({ type: 'asset', fileName: 'licences.txt', source: text })
    },
  }
}
