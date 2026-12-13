/**
 * C# harness generation, shared by the browser runner and the CI reference
 * check so both wrap learner code identically. Browser-safe (no Node APIs).
 *
 * Two compilation units:
 *   harness.cs  — usings, ListNode/TreeNode, codecs and `__Harness.Run(argsJson)`
 *   solution.cs — the learner's members inside `namespace Learner { public class Solution { … } }`
 */
import type { ChallengeMeta } from './challenge.ts'
import { pascal } from './starters.ts'
import { csType, parseType, type ValueType } from './types.ts'

/** Imports available to learner code. */
export const CSHARP_USINGS = ['System', 'System.Collections.Generic', 'System.Linq', 'System.Text']

export const CSHARP_HELPERS = `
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

/** Calls the learner's PascalCase method with decoded arguments and encodes the result. */
export function csharpInvocation(meta: ChallengeMeta, solution: string): string {
  const args = meta.entry.parameters.map((p, i) => decoder(parseType(p.type) as ValueType, `a[${i}]`)).join(', ')
  return `Codec.Out(new ${solution}().${pascal(meta.entry.name)}(${args}))`
}

/** harness.cs for the browser runner: `__Harness.Run(argsJson)` returns the encoded result as JSON. */
export function csharpHarness(meta: ChallengeMeta): string {
  const usings = [...CSHARP_USINGS, 'System.Text.Json', 'System.Text.Json.Nodes'].map((u) => `using ${u};`).join('\n')
  return `${usings}

public static class __Harness
{
    public static string Run(string argsJson)
    {
        using var doc = JsonDocument.Parse(argsJson);
        var a = doc.RootElement.EnumerateArray().ToArray();
        return ${csharpInvocation(meta, 'Learner.Solution')}?.ToJsonString() ?? "null";
    }
}
${CSHARP_HELPERS}`
}

/** solution.cs: learner code wrapped in the Solution class. */
export function csharpSolution(source: string): { text: string; lineOffset: number } {
  const usings = CSHARP_USINGS.map((u) => `using ${u};`)
  const before = [...usings, 'namespace Learner', '{', 'public class Solution', '{']
  return { text: [...before, source, '}', '}', ''].join('\n'), lineOffset: before.length }
}
