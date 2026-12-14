/**
 * Verifies C# reference solutions with the .NET SDK (in CI, where it's
 * installed). Generates one console project with a file per challenge, each
 * holding the reference's own usings and its members inside a `Solution`
 * class, runs all cases, and judges the results with the same judge the
 * browser uses.
 *
 * This checks the references and our C# conventions (generated Solution class,
 * no implicit usings, ListNode/TreeNode shapes). It is not the browser runtime.
 *
 * Query labs also get their model and runner (query.ts) in a file of their own,
 * and each `checks/*.cs` is built and judged like the reference, in a nested
 * namespace, so wrong solutions must fail and accepted ones must pass.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CSHARP_HELPERS, CSHARP_USINGS, FUNCTION_STYLES, QUERY_USINGS, csharpInvocation, judgeSuite, queryLabSource, starterFor, usingDirectives, type CaseReport, type SuiteResult } from '@practice/judge'
import type { LoadedChallenge } from './load.ts'

const ns = (id: string) => 'Challenge_' + id.replaceAll('-', '_')

const indent = (code: string) => code.trimEnd().replace(/^/gm, '        ')

/** Splits C# code into its leading usings and the members after them. */
function splitUsings(code: string): { usings: string; members: string } {
  const lastUsing = usingDirectives(code).at(-1)?.line ?? 0
  const lines = code.trimEnd().split('\n')
  return { usings: lines.slice(0, lastUsing).join('\n'), members: lines.slice(lastUsing).join('\n').replace(/^\n+/, '') }
}

/**
 * Each starter style in a file and class of its own, with only its own usings,
 * so the build proves they compile (the block one with a throw added).
 */
function starterFiles(challenge: LoadedChallenge): Record<string, string> {
  const files: Record<string, string> = {}
  const styles = challenge.meta.entry.kind === 'class' ? FUNCTION_STYLES.csharp.slice(0, 1) : FUNCTION_STYLES.csharp
  for (const { style } of styles) {
    const code = starterFor(challenge.meta, 'csharp', style).replace(/^(\s*)\/\/ Your code here$/gm, '$1throw new NotImplementedException();')
    const { usings, members } = splitUsings(code)
    files[`${ns(challenge.meta.id)}_Starter_${style}.cs`] = `${usings}

namespace ${ns(challenge.meta.id)}.Starters
{
    public class Starter_${style}
    {
${indent(members)}
    }
}
`
  }
  return files
}

/**
 * C# source for one solution of a challenge (the reference, or a check), in a
 * file of its own so it sees only the usings it writes (nothing is imported
 * implicitly, as for learners).
 */
export function challengeSource(challenge: LoadedChallenge, code = challenge.references.csharp!, namespace = ns(challenge.meta.id)): string {
  const { meta } = challenge
  const { usings, members } = splitUsings(code)
  return `${usings}

namespace ${namespace}
{
    public class Solution
    {
${indent(members)}
    }

    public static class Runner
    {
        public static System.Text.Json.Nodes.JsonNode? Run(System.Text.Json.JsonElement[] a) => ${csharpInvocation(meta, 'Solution')};
    }
}
`
}

/** A query lab's model and runner, with their own usings, in the challenge's namespace. */
function modelSource(challenge: LoadedChallenge): string | null {
  const { entry } = challenge.meta
  if (entry.kind !== 'query') return null
  return `${QUERY_USINGS.map((u) => `using ${u};`).join('\n')}

namespace ${ns(challenge.meta.id)}
{
${indent(queryLabSource(entry.model, entry.returns))}
}
`
}

/** The C# checks of a challenge, each with the key its results come back under. */
export function checkSolutions(challenge: LoadedChallenge): { key: string; file: string; kind: 'wrong' | 'accepted'; namespace: string; source: string }[] {
  const id = challenge.meta.id
  const name = (file: string) => file.split('/').at(-1)!.replace(/\.cs$/, '').replaceAll('-', '_')
  return [
    ...challenge.wrongCs.map((c) => ({ ...c, kind: 'wrong' as const })),
    ...challenge.acceptedCs.map((c) => ({ ...c, kind: 'accepted' as const })),
  ].map((c) => ({ key: `${id}#${c.file}`, file: c.file, kind: c.kind, namespace: `${ns(id)}.${name(c.file)}`, source: challengeSource(challenge, c.source, `${ns(id)}.${name(c.file)}`) }))
}

/** Every C# file for one challenge: the reference, each starter style, any model and each C# check. */
export function challengeFiles(challenge: LoadedChallenge): Record<string, string> {
  const model = modelSource(challenge)
  return {
    [`${ns(challenge.meta.id)}.cs`]: challengeSource(challenge),
    ...starterFiles(challenge),
    ...(model ? { [`${ns(challenge.meta.id)}_Model.cs`]: model } : {}),
    ...Object.fromEntries(checkSolutions(challenge).map((c) => [`${c.namespace}.cs`, c.source])),
  }
}

export function programSource(challenges: LoadedChallenge[]): string {
  const usings = [...CSHARP_USINGS, 'System.IO', 'System.Text.Json', 'System.Text.Json.Nodes'].map((u) => `using ${u};`).join('\n')
  const table = challenges
    .flatMap((c) => [`    ["${c.meta.id}"] = ${ns(c.meta.id)}.Runner.Run,`, ...checkSolutions(c).map((k) => `    ["${k.key}"] = ${k.namespace}.Runner.Run,`)])
    .join('\n')
  return `${usings}

var runners = new Dictionary<string, Func<JsonElement[], JsonNode?>>
{
${table}
};
using var manifest = JsonDocument.Parse(File.ReadAllText(args[0]));
var output = new JsonArray();
foreach (var challenge in manifest.RootElement.EnumerateObject())
{
    foreach (var testCase in challenge.Value.EnumerateArray())
    {
        var row = new JsonObject { ["challenge"] = challenge.Name, ["caseId"] = testCase.GetProperty("id").GetString() };
        try
        {
            row["value"] = runners[challenge.Name](testCase.GetProperty("args").EnumerateArray().ToArray());
        }
        catch (Exception e)
        {
            row["error"] = e.GetType().Name + ": " + e.Message;
        }
        output.Add(row);
    }
}
File.WriteAllText(args[1], output.ToJsonString());

${CSHARP_HELPERS}
`
}

const PROJECT = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net11.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>disable</ImplicitUsings>
    <TreatWarningsAsErrors>false</TreatWarningsAsErrors>
    <InvariantGlobalization>true</InvariantGlobalization>
  </PropertyGroup>
  <ItemGroup>
    <!-- Query labs: the same EF Core and SQLite the browser runner ships (src/dotnet/CSharpRunner). -->
    <PackageReference Include="Microsoft.EntityFrameworkCore.Sqlite" Version="11.0.1" />
  </ItemGroup>
</Project>
`

export type CSharpCheckResult = { file: string; kind: 'wrong' | 'accepted'; result: SuiteResult }

/**
 * Builds and runs every C# reference and C# check. Returns one suite result per
 * challenge (and per check), or a build error.
 */
export function runCSharpReferences(
  challenges: LoadedChallenge[],
): { ok: true; results: Map<string, SuiteResult>; checks: Map<string, CSharpCheckResult[]> } | { ok: false; error: string } {
  const withCs = challenges.filter((c) => c.references.csharp)
  const dir = mkdtempSync(join(tmpdir(), 'csharp-refs-'))
  try {
    writeFileSync(join(dir, 'References.csproj'), PROJECT)
    writeFileSync(join(dir, 'Program.cs'), programSource(withCs))
    for (const c of withCs) for (const [file, source] of Object.entries(challengeFiles(c))) writeFileSync(join(dir, file), source)
    const cases = (c: LoadedChallenge) => c.cases.map((tc) => ({ id: tc.id, args: tc.args }))
    const manifest = Object.fromEntries(withCs.flatMap((c) => [[c.meta.id, cases(c)], ...checkSolutions(c).map((k) => [k.key, cases(c)])]))
    writeFileSync(join(dir, 'cases.json'), JSON.stringify(manifest))
    const build = spawnSync('dotnet', ['build', '-c', 'Release', '-nologo', '-v', 'q', '-clp:NoSummary'], { cwd: dir, encoding: 'utf8' })
    if (build.error) return { ok: false, error: `Could not start dotnet: ${build.error.message}` }
    if (build.status !== 0) return { ok: false, error: (build.stdout + build.stderr).trim() }
    const run = spawnSync('dotnet', ['bin/Release/net11.0/References.dll', 'cases.json', 'out.json'], {
      cwd: dir,
      encoding: 'utf8',
      timeout: 120_000,
    })
    if (run.status !== 0) return { ok: false, error: (run.stdout + run.stderr).trim() || 'The C# harness failed.' }
    const rows = JSON.parse(readFileSync(join(dir, 'out.json'), 'utf8')) as {
      challenge: string
      caseId: string
      value?: unknown
      error?: string
    }[]
    const judge = (c: LoadedChallenge, key: string) => {
      const reports: CaseReport[] = rows
        .filter((r) => r.challenge === key)
        .map((r) =>
          r.error !== undefined
            ? { caseId: r.caseId, outcome: 'threw', error: r.error, stdout: '', durationMs: 0 }
            : { caseId: r.caseId, outcome: 'returned', value: r.value ?? null, stdout: '', durationMs: 0 },
        )
      return judgeSuite(c.meta, c.cases, reports)
    }
    const results = new Map<string, SuiteResult>()
    const checks = new Map<string, CSharpCheckResult[]>()
    for (const c of withCs) {
      results.set(c.meta.id, judge(c, c.meta.id))
      const own = checkSolutions(c).map((k) => ({ file: k.file, kind: k.kind, result: judge(c, k.key) }))
      if (own.length) checks.set(c.meta.id, own)
    }
    return { ok: true, results, checks }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
