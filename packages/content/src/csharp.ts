/**
 * Verifies C# reference solutions with the .NET SDK (in CI, where it's
 * installed). Generates one console project with a file per challenge, each
 * holding the reference's own usings and its members inside a `Solution`
 * class, runs all cases, and judges the results with the same judge the
 * browser uses.
 *
 * This checks the references and our C# conventions (generated Solution class,
 * no implicit usings, ListNode/TreeNode shapes). It is not the browser runtime.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CSHARP_HELPERS, CSHARP_USINGS, FUNCTION_STYLES, csharpInvocation, judgeSuite, starterFor, usingDirectives, type CaseReport, type SuiteResult } from '@practice/judge'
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
  for (const { style } of FUNCTION_STYLES.csharp) {
    const code = starterFor(challenge.meta, 'csharp', style).replace(/^(\s*)\/\/ Your code here$/m, '$1throw new NotImplementedException();')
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
 * C# source for one challenge, in a file of its own so it sees only the usings
 * its reference writes (nothing is imported implicitly, as for learners).
 */
export function challengeSource(challenge: LoadedChallenge): string {
  const { meta } = challenge
  const { usings, members } = splitUsings(challenge.references.csharp!)
  return `${usings}

namespace ${ns(meta.id)}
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

/** Every C# file for one challenge: the reference and each starter style. */
export function challengeFiles(challenge: LoadedChallenge): Record<string, string> {
  return { [`${ns(challenge.meta.id)}.cs`]: challengeSource(challenge), ...starterFiles(challenge) }
}

export function programSource(challenges: LoadedChallenge[]): string {
  const usings = [...CSHARP_USINGS, 'System.IO', 'System.Text.Json', 'System.Text.Json.Nodes'].map((u) => `using ${u};`).join('\n')
  const table = challenges.map((c) => `    ["${c.meta.id}"] = ${ns(c.meta.id)}.Runner.Run,`).join('\n')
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
</Project>
`

/** Builds and runs every C# reference. Returns one suite result per challenge, or a build error. */
export function runCSharpReferences(
  challenges: LoadedChallenge[],
): { ok: true; results: Map<string, SuiteResult> } | { ok: false; error: string } {
  const withCs = challenges.filter((c) => c.references.csharp)
  const dir = mkdtempSync(join(tmpdir(), 'csharp-refs-'))
  try {
    writeFileSync(join(dir, 'References.csproj'), PROJECT)
    writeFileSync(join(dir, 'Program.cs'), programSource(withCs))
    for (const c of withCs) for (const [file, source] of Object.entries(challengeFiles(c))) writeFileSync(join(dir, file), source)
    const manifest = Object.fromEntries(withCs.map((c) => [c.meta.id, c.cases.map((tc) => ({ id: tc.id, args: tc.args }))]))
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
    const results = new Map<string, SuiteResult>()
    for (const c of withCs) {
      const reports: CaseReport[] = rows
        .filter((r) => r.challenge === c.meta.id)
        .map((r) =>
          r.error !== undefined
            ? { caseId: r.caseId, outcome: 'threw', error: r.error, stdout: '', durationMs: 0 }
            : { caseId: r.caseId, outcome: 'returned', value: r.value ?? null, stdout: '', durationMs: 0 },
        )
      results.set(c.meta.id, judgeSuite(c.meta, c.cases, reports))
    }
    return { ok: true, results }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
