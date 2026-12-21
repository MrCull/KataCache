using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices.JavaScript;
using System.Text.Json;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;

// [JSExport] works only in the browser, which is the only place this runs.
[assembly: System.Runtime.Versioning.SupportedOSPlatform("browser")]

// The JS worker drives everything through the [JSExport] methods below.
return;

public static partial class CSharpRunner
{
    const int MaxStdout = 64 * 1024;
    static readonly List<MetadataReference> References = new();
    static Assembly? compiled;

    /// <summary>Adds a reference assembly (from the .NET reference pack) for compiling learner code.</summary>
    [JSExport]
    public static void AddReference(byte[] image) => References.Add(MetadataReference.CreateFromImage(image));

    /// <summary>Compiles harness + learner source. Returns {"ok":bool,"diagnostics":[…]} with learner-relative lines:
    /// the errors, or when it compiled, warnings about collections compared by reference.</summary>
    [JSExport]
    public static string Compile(string harness, string learner, int learnerLineOffset)
    {
        var parse = new CSharpParseOptions(LanguageVersion.Latest);
        var trees = new[]
        {
            CSharpSyntaxTree.ParseText(harness, parse, "harness.cs"),
            CSharpSyntaxTree.ParseText(learner, parse, "solution.cs"),
        };
        var options = new CSharpCompilationOptions(
            OutputKind.DynamicallyLinkedLibrary,
            optimizationLevel: OptimizationLevel.Release,
            nullableContextOptions: NullableContextOptions.Enable,
            allowUnsafe: false,
            // Browser WebAssembly is single-threaded: Roslyn's parallel build throws PlatformNotSupported.
            concurrentBuild: false);
        var compilation = CSharpCompilation.Create("Learner" + Guid.NewGuid().ToString("N"), trees, References, options);
        using var image = new MemoryStream();
        var result = compilation.Emit(image);
        var errors = result.Diagnostics
            .Where(d => d.Severity == DiagnosticSeverity.Error)
            .Take(50)
            .Select(d =>
            {
                var span = d.Location.GetLineSpan();
                bool inLearner = d.Location.SourceTree?.FilePath == "solution.cs";
                int line = span.StartLinePosition.Line + 1 - (inLearner ? learnerLineOffset : 0);
                return new Dictionary<string, object>
                {
                    ["line"] = inLearner ? Math.Max(line, 1) : 0,
                    ["column"] = span.StartLinePosition.Character + 1,
                    ["message"] = $"{d.Id}: {d.GetMessage()}",
                    ["inLearner"] = inLearner,
                };
            })
            .ToList();
        if (!result.Success)
        {
            compiled = null;
            return JsonSerializer.Serialize(new Dictionary<string, object> { ["ok"] = false, ["diagnostics"] = errors });
        }
        compiled = Assembly.Load(image.ToArray());
        var warnings = ReferenceComparisons.Find(compilation.GetSemanticModel(trees[1]))
            .Take(50)
            .Select(c =>
            {
                var start = c.Location.GetLineSpan().StartLinePosition;
                return new Dictionary<string, object>
                {
                    ["line"] = Math.Max(start.Line + 1 - learnerLineOffset, 1),
                    ["column"] = start.Character + 1,
                    ["message"] = c.Message,
                    ["inLearner"] = true,
                };
            })
            .ToList();
        return JsonSerializer.Serialize(new Dictionary<string, object> { ["ok"] = true, ["diagnostics"] = warnings });
    }

    /// <summary>Runs one case. Returns {"outcome":"returned","value":"<json>"} or {"outcome":"threw","error":…}, plus stdout.</summary>
    [JSExport]
    public static string RunCase(string argsJson)
    {
        var output = new StringWriter();
        var original = Console.Out;
        Console.SetOut(output);
        var result = new Dictionary<string, object>();
        try
        {
            var run = compiled!.GetType("__Harness")!.GetMethod("Run")!;
            result["outcome"] = "returned";
            result["value"] = (string)run.Invoke(null, new object[] { argsJson })!;
        }
        catch (TargetInvocationException e)
        {
            var inner = e.InnerException ?? e;
            result["outcome"] = "threw";
            result["error"] = $"{inner.GetType().Name}: {inner.Message}\n{inner.StackTrace}".Trim();
        }
        finally
        {
            Console.SetOut(original);
        }
        var stdout = output.ToString();
        result["stdout"] = stdout.Length > MaxStdout ? stdout[..MaxStdout] + "\n… output truncated" : stdout;
        return JsonSerializer.Serialize(result);
    }
}
