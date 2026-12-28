/**
 * Java: starters, and the generated Main.java that runs one case of a learner's
 * Solution.java (or class) with teavm-javac in the runner. Browser-safe.
 *
 * The runner passes Main two arguments: the case's args as JSON, and a token.
 * Main prints its report as one line on standard error, prefixed with the token,
 * so nothing the learner prints can pass for it. The report is
 * `{"outcome":"returned","value":…}` or `{"outcome":"threw","error":"…"}`, and a
 * class case's value is the `{ results, error? }` shape described in classes.ts.
 */
import type { ChallengeMeta, Parameter } from './challenge.ts'
import { VOID, type ClassEntry } from './classes.ts'

/** Java's spelling of a signature type: `int[]`, `String`, `ListNode`… */
export function javaType(type: string): string {
  if (type === VOID) return 'void'
  if (type.endsWith('[]')) return javaType(type.slice(0, -2)) + '[]'
  if (type.startsWith('list<')) return 'ListNode'
  if (type.startsWith('tree<')) return 'TreeNode'
  return ({ boolean: 'boolean', string: 'String', int32: 'int' } as Record<string, string>)[type]!
}

/** The simplest value of a type, so a starter compiles and runs as written. */
function blank(type: string): string {
  if (type.endsWith('[]')) {
    const depth = type.split('[]').length - 1
    return `new ${javaType(type.slice(0, -2 * depth))}[0]${'[]'.repeat(depth - 1)}`
  }
  return ({ boolean: 'false', string: '""', int32: '0' } as Record<string, string>)[type] ?? 'null'
}

const params = (ps: Parameter[]) => ps.map((p) => `${javaType(p.type)} ${p.name}`).join(', ')

function method(head: string, returns: string): string {
  return `    ${head} {\n        // Your code here\n${returns === VOID ? '' : `        return ${blank(returns)};\n`}    }`
}

const IMPORTS = 'import java.util.*;\n\n'

export function javaStarter(entry: ChallengeMeta['entry']): string {
  if (entry.kind !== 'function' && entry.kind !== 'class') throw new Error('Java is for algorithms')
  if (entry.kind === 'function') {
    return `${IMPORTS}class Solution {\n${method(`public ${javaType(entry.returns)} ${entry.name}(${params(entry.parameters)})`, entry.returns)}\n}\n`
  }
  const members = [
    method(`public ${entry.name}(${params(entry.constructor)})`, VOID),
    ...entry.methods.map((m) => method(`public ${javaType(m.returns)} ${m.name}(${params(m.parameters)})`, m.returns)),
  ]
  return `${IMPORTS}class ${entry.name} {\n${members.join('\n\n')}\n}\n`
}

/** A Java expression that converts `from` (parsed JSON) to `type`. */
function decode(type: string, from: string): string {
  if (type.startsWith('list<')) return `Codec.list(${from})`
  if (type.startsWith('tree<')) return `Codec.tree(${from})`
  if (type.endsWith('[]')) return `Codec.${arrayName(type)}(${from})`
  return ({ boolean: `(Boolean) ${from}`, string: `(String) ${from}`, int32: `Codec.i(${from})` } as Record<string, string>)[type]!
}

const arrayName = (type: string) => 'a_' + type.replaceAll('[]', '_a').replace('int32', 'int')

/** One decoder method per array type the signature uses, each built on the next shallower one. */
function arrayDecoders(types: string[]): string {
  const needed = new Set<string>()
  for (let type of types) {
    while (type.endsWith('[]')) {
      needed.add(type)
      type = type.slice(0, -2)
    }
  }
  return [...needed]
    .sort()
    .map((type) => {
      const element = type.slice(0, -2)
      const java = javaType(type)
      const base = java.slice(0, java.indexOf('['))
      const dims = java.slice(java.indexOf('[') + 2)
      return `    static ${java} ${arrayName(type)}(Object o) {\n        List<Object> l = (List<Object>) o;\n        ${java} a = new ${base}[l.size()]${dims};\n        for (int i = 0; i < a.length; i++) a[i] = ${decode(element, 'l.get(i)')};\n        return a;\n    }`
    })
    .join('\n')
}

/** The classes every Java challenge can use. The editor suggests their members too. */
export const JAVA_HELPERS = `class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}

class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;
    TreeNode() {}
    TreeNode(int val) { this.val = val; }
    TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; }
}
`

/** Main.java for a challenge: parses the case, calls the learner's code and reports. */
export function javaHarness(meta: ChallengeMeta): string {
  const entry = meta.entry
  if (entry.kind !== 'function' && entry.kind !== 'class') throw new Error('Java is for algorithms')
  let run: string
  let types: string[]
  if (entry.kind === 'function') {
    types = [...entry.parameters.map((p) => p.type), entry.returns]
    const args = entry.parameters.map((p, i) => decode(p.type, `a.get(${i})`)).join(', ')
    // A list or tree comes back as its values, so an empty one (null) is [].
    const out = entry.returns.startsWith('list<') || entry.returns.startsWith('tree<') ? 'Codec.nodes' : 'Codec.out'
    run = `        return ${out}(new Solution().${entry.name}(${args}));`
  } else {
    types = [...entry.constructor, ...entry.methods.flatMap((m) => m.parameters)].map((p) => p.type).concat(entry.methods.map((m) => m.returns).filter((r) => r !== VOID))
    run = classRun(entry)
  }
  return `import java.util.*;

${JAVA_HELPERS}
public class Main {
    public static void main(String[] args) {
        String report;
        try {
            report = "{\\"outcome\\":\\"returned\\",\\"value\\":" + run((List<Object>) new Json(args[0]).value()) + "}";
        } catch (Throwable e) {
            report = "{\\"outcome\\":\\"threw\\",\\"error\\":" + Json.quote(Codec.describe(e)) + "}";
        }
        System.err.println(args[1] + report);
    }

    static String run(List<Object> a) {
${run}
    }
}

class Codec {
    static int i(Object o) { return (int) (long) (Long) o; }

${arrayDecoders(types)}

    static ListNode list(Object o) {
        ListNode head = new ListNode(), tail = head;
        for (Object v : (List<Object>) o) tail = tail.next = new ListNode(i(v));
        return head.next;
    }

    static TreeNode tree(Object o) {
        List<Object> l = (List<Object>) o;
        if (l.isEmpty()) return null;
        TreeNode root = new TreeNode(i(l.get(0)));
        ArrayDeque<TreeNode> open = new ArrayDeque<>();
        open.add(root);
        for (int k = 1; k < l.size(); ) {
            TreeNode n = open.poll();
            if (l.get(k) != null) open.add(n.left = new TreeNode(i(l.get(k))));
            k++;
            if (k < l.size() && l.get(k) != null) open.add(n.right = new TreeNode(i(l.get(k))));
            k++;
        }
        return root;
    }

    static final int MAX_NODES = 100000;

    /** The learner's return value as JSON; lists and trees as their values, refusing cycles and shared nodes. */
    static String out(Object v) {
        StringBuilder b = new StringBuilder();
        write(b, v);
        return b.toString();
    }

    static String nodes(Object v) { return v == null ? "[]" : out(v); }

    static void write(StringBuilder b, Object v) {
        if (v == null) b.append("null");
        else if (v instanceof String) b.append(Json.quote((String) v));
        else if (v instanceof Integer || v instanceof Boolean) b.append(String.valueOf(v));
        else if (v instanceof int[]) { int[] a = (int[]) v; b.append('['); for (int k = 0; k < a.length; k++) { if (k > 0) b.append(','); b.append(a[k]); } b.append(']'); }
        else if (v instanceof boolean[]) { boolean[] a = (boolean[]) v; b.append('['); for (int k = 0; k < a.length; k++) { if (k > 0) b.append(','); b.append(a[k]); } b.append(']'); }
        else if (v instanceof Object[]) { Object[] a = (Object[]) v; b.append('['); for (int k = 0; k < a.length; k++) { if (k > 0) b.append(','); write(b, a[k]); } b.append(']'); }
        else if (v instanceof List) { List<?> a = (List<?>) v; b.append('['); for (int k = 0; k < a.size(); k++) { if (k > 0) b.append(','); write(b, a.get(k)); } b.append(']'); }
        else if (v instanceof ListNode) {
            Set<ListNode> seen = Collections.newSetFromMap(new IdentityHashMap<>());
            b.append('[');
            for (ListNode n = (ListNode) v; n != null; n = n.next) {
                if (!seen.add(n) || seen.size() > MAX_NODES) throw new IllegalStateException("The returned list has a cycle or is too long.");
                if (n != v) b.append(',');
                b.append(n.val);
            }
            b.append(']');
        } else if (v instanceof TreeNode) {
            Set<TreeNode> seen = Collections.newSetFromMap(new IdentityHashMap<>());
            List<TreeNode> level = new ArrayList<>();
            level.add((TreeNode) v);
            List<String> out = new ArrayList<>();
            for (int k = 0; k < level.size(); k++) {
                TreeNode n = level.get(k);
                if (n == null) { out.add("null"); continue; }
                if (!seen.add(n) || seen.size() > MAX_NODES) throw new IllegalStateException("The returned tree has a cycle or a shared node.");
                out.add(String.valueOf(n.val));
                level.add(n.left);
                level.add(n.right);
            }
            while (!out.isEmpty() && out.get(out.size() - 1).equals("null")) out.remove(out.size() - 1);
            b.append('[').append(String.join(",", out)).append(']');
        } else throw new IllegalStateException("Return a value of the declared type.");
    }

    static String describe(Throwable e) {
        if (e instanceof StackOverflowError) return "StackOverflowError: your code went too many calls deep.";
        // TeaVM's class library has no getClass() or getMessage() here; toString() gives "java.lang.X: message".
        return String.valueOf(e).replaceFirst("^(?:[a-z0-9_]+\\\\.)+", "");
    }
}

/** A small JSON reader for case arguments: TeaVM's class library has none. Numbers are whole (Long). */
class Json {
    private final String s;
    private int p;
    Json(String s) { this.s = s; }

    Object value() {
        char c = s.charAt(p);
        if (c == '[') {
            p++;
            List<Object> l = new ArrayList<>();
            if (s.charAt(p) == ']') { p++; return l; }
            while (true) {
                l.add(value());
                if (s.charAt(p++) == ']') return l;
            }
        }
        if (c == '"') {
            StringBuilder b = new StringBuilder();
            for (p++; s.charAt(p) != '"'; p++) {
                char d = s.charAt(p);
                if (d == '\\\\') {
                    char e = s.charAt(++p);
                    if (e == 'u') { b.append((char) Integer.parseInt(s.substring(p + 1, p + 5), 16)); p += 4; }
                    else b.append(e == 'n' ? '\\n' : e == 't' ? '\\t' : e == 'r' ? '\\r' : e == 'b' ? '\\b' : e == 'f' ? '\\f' : e);
                } else b.append(d);
            }
            p++;
            return b.toString();
        }
        if (s.startsWith("true", p)) { p += 4; return Boolean.TRUE; }
        if (s.startsWith("false", p)) { p += 5; return Boolean.FALSE; }
        if (s.startsWith("null", p)) { p += 4; return null; }
        int start = p;
        while (p < s.length() && "-0123456789".indexOf(s.charAt(p)) >= 0) p++;
        return Long.parseLong(s.substring(start, p));
    }

    static String quote(String v) {
        StringBuilder b = new StringBuilder("\\"");
        for (int k = 0; k < v.length(); k++) {
            char c = v.charAt(k);
            if (c == '"' || c == '\\\\') b.append('\\\\').append(c);
            else if (c < 0x20) b.append(String.format("\\\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append('"').toString();
    }
}
`
}

/** Drives a class case: construct, call each method in order, and report results so far if one throws. */
function classRun(entry: ClassEntry): string {
  const ctor = entry.constructor.map((p, i) => decode(p.type, `c.get(${i})`)).join(', ')
  const arms = entry.methods.map((m) => {
    const args = m.parameters.map((p, i) => decode(p.type, `call.get(${i + 1})`)).join(', ')
    const invoke = `o.${m.name}(${args})`
    return `                    case "${m.name}": ${m.returns === VOID ? `${invoke}; results.add("null");` : `results.add(Codec.out(${invoke}));`} break;`
  })
  return `        List<String> results = new ArrayList<>();
        List<Object> c = (List<Object>) a.get(0);
        List<Object> calls = (List<Object>) a.get(1);
        ${entry.name} o;
        try {
            o = new ${entry.name}(${ctor});
        } catch (Throwable e) {
            return failed(results, 0, e);
        }
        for (int k = 0; k < calls.size(); k++) {
            List<Object> call = (List<Object>) calls.get(k);
            try {
                switch ((String) call.get(0)) {
${arms.join('\n')}
                    default: throw new IllegalStateException("${entry.name} has no method " + call.get(0));
                }
            } catch (Throwable e) {
                return failed(results, k + 1, e);
            }
        }
        return "{\\"results\\":[" + String.join(",", results) + "]}";
    }

    static String failed(List<String> results, int call, Throwable e) {
        return "{\\"results\\":[" + String.join(",", results) + "],\\"error\\":{\\"call\\":" + call + ",\\"message\\":" + Json.quote(Codec.describe(e)) + "}}";`
}
