/**
 * Verifies C# reference solutions with the .NET SDK (in CI, where it's
 * installed). Generates one console project holding every challenge's
 * reference inside its own `Solution` class, runs all cases, and judges the
 * results with the same judge the browser uses.
 *
 * This checks the references and our C# conventions (generated Solution class,
 * standard imports, ListNode/TreeNode shapes). It is not the browser runtime.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { csType, judgeSuite, parseType, pascal, type CaseReport, type SuiteResult, type ValueType } from '@practice/judge'
import type { LoadedChallenge } from './load.ts'

export const CSHARP_USINGS = ['System', 'System.Collections.Generic', 'System.Linq', 'System.Text']

const HELPERS = `
public class ListNode
{
    public int val;
    public ListNode? next;
    public ListNode(int val = 0, ListNode? next = null) { this.val = val; this.next = next; }
}

public class TreeNode
{
    public int val;
    public TreeNode? left;
    public TreeNode? right;
    public TreeNode(int val = 0, TreeNode? left = null, TreeNode? right = null) { this.val = val; this.left = left; this.right = right; }
}

public static class Codec
{
    const int MaxNodes = 200_000;

    public static T Json<T>(JsonElement e) => JsonSerializer.Deserialize<T>(e.GetRawText())!;

    public static ListNode? List(JsonElement e)
    {
        var values = e.EnumerateArray().Select(v => v.GetInt32()).ToArray();
        ListNode? head = null;
        for (int i = values.Length - 1; i >= 0; i--) head = new ListNode(values[i], head);
        return head;
    }

    public static TreeNode? Tree(JsonElement e)
    {
        var values = e.EnumerateArray().ToArray();
        if (values.Length == 0) return null;
        var root = new TreeNode(values[0].GetInt32());
        var queue = new List<TreeNode> { root };
        int i = 1;
        for (int q = 0; q < queue.Count && i < values.Length; q++)
        {
            var node = queue[q];
            if (i < values.Length && values[i].ValueKind != JsonValueKind.Null) queue.Add(node.left = new TreeNode(values[i].GetInt32()));
            i++;
            if (i < values.Length && values[i].ValueKind != JsonValueKind.Null) queue.Add(node.right = new TreeNode(values[i].GetInt32()));
            i++;
        }
        return root;
    }

    public static JsonNode? Out<T>(T value) => JsonSerializer.SerializeToNode(value);

    public static JsonNode Out(ListNode? head)
    {
        var array = new JsonArray();
        var seen = new HashSet<ListNode>(ReferenceEqualityComparer.Instance);
        for (var node = head; node != null; node = node.next)
        {
            if (!seen.Add(node)) throw new InvalidOperationException("The returned list has a cycle.");
            if (seen.Count > MaxNodes) throw new InvalidOperationException("The returned list is too long.");
            array.Add(node.val);
        }
        return array;
    }

    public static JsonNode Out(TreeNode? root)
    {
        var values = new List<int?>();
        var seen = new HashSet<TreeNode>(ReferenceEqualityComparer.Instance);
        var queue = new List<TreeNode?> { root };
        for (int q = 0; q < queue.Count; q++)
        {
            var node = queue[q];
            if (node == null) { values.Add(null); continue; }
            if (!seen.Add(node)) throw new InvalidOperationException("The returned tree reaches the same node twice.");
            if (seen.Count > MaxNodes) throw new InvalidOperationException("The returned tree is too large.");
            values.Add(node.val);
            queue.Add(node.left);
            queue.Add(node.right);
        }
        while (values.Count > 0 && values[^1] == null) values.RemoveAt(values.Count - 1);
        var array = new JsonArray();
        foreach (var v in values) array.Add(v is int n ? JsonValue.Create(n) : null);
        return array;
    }
}
`

function decoder(type: ValueType, arg: string): string {
  if (type.kind === 'list') return `Codec.List(${arg})`
  if (type.kind === 'tree') return `Codec.Tree(${arg})`
  return `Codec.Json<${csType(type)}>(${arg})`
}

const ns = (id: string) => 'Challenge_' + id.replaceAll('-', '_')

/** C# source for one challenge: its reference inside a Solution class, plus a runner. */
export function challengeSource(challenge: LoadedChallenge): string {
  const { meta } = challenge
  const args = meta.entry.parameters.map((p, i) => decoder(parseType(p.type) as ValueType, `a[${i}]`)).join(', ')
  const body = challenge.references.csharp!.trimEnd().replace(/^/gm, '        ')
  return `namespace ${ns(meta.id)}
{
    public class Solution
    {
${body}
    }

    public static class Runner
    {
        public static JsonNode? Run(JsonElement[] a) => Codec.Out(new Solution().${pascal(meta.entry.name)}(${args}));
    }
}
`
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

${HELPERS}

${challenges.map(challengeSource).join('\n')}`
}

const PROJECT = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net10.0</TargetFramework>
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
    const manifest = Object.fromEntries(withCs.map((c) => [c.meta.id, c.cases.map((tc) => ({ id: tc.id, args: tc.args }))]))
    writeFileSync(join(dir, 'cases.json'), JSON.stringify(manifest))
    const build = spawnSync('dotnet', ['build', '-c', 'Release', '-nologo', '-v', 'q', '-clp:NoSummary'], { cwd: dir, encoding: 'utf8' })
    if (build.error) return { ok: false, error: `Could not start dotnet: ${build.error.message}` }
    if (build.status !== 0) return { ok: false, error: (build.stdout + build.stderr).trim() }
    const run = spawnSync('dotnet', ['bin/Release/net10.0/References.dll', 'cases.json', 'out.json'], {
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
