using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.InteropServices.JavaScript;
using System.Text.Json;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using Microsoft.CodeAnalysis.Text;

// [JSExport] works only in the browser, which is the only place this runs.
[assembly: System.Runtime.Versioning.SupportedOSPlatform("browser")]

// The app's C# analysis worker drives everything through the [JSExport] methods below.
// Analysis only: nothing here emits, loads or runs code.
return;

public static partial class CSharpAnalysis
{
    const int MaxDiagnostics = 100;
    const int MaxCompletions = 400;
    static readonly List<MetadataReference> References = new();
    static readonly CSharpParseOptions Parse = new(LanguageVersion.Latest);
    static readonly CSharpCompilationOptions Options = new(
        OutputKind.DynamicallyLinkedLibrary,
        nullableContextOptions: NullableContextOptions.Enable,
        // Browser WebAssembly is single-threaded.
        concurrentBuild: false);

    static readonly string[] Keywords = SyntaxFacts.GetKeywordKinds()
        .Concat(SyntaxFacts.GetContextualKeywordKinds())
        .Select(SyntaxFacts.GetText)
        .Where(k => k.Length > 0 && char.IsLetter(k[0]) && !k.StartsWith("__"))
        .Distinct()
        .Order()
        .ToArray();

    // The harness tree is the same for every keystroke on a challenge: parse it once.
    static string? harnessText;
    static SyntaxTree? harnessTree;

    /// <summary>Adds a reference assembly (from the .NET reference pack).</summary>
    [JSExport]
    public static void AddReference(byte[] image) => References.Add(MetadataReference.CreateFromImage(image));

    static (CSharpCompilation compilation, SyntaxTree learner) Build(string harness, string learner)
    {
        if (harness != harnessText)
        {
            harnessText = harness;
            harnessTree = CSharpSyntaxTree.ParseText(harness, Parse, "harness.cs");
        }
        var tree = CSharpSyntaxTree.ParseText(learner, Parse, "solution.cs");
        return (CSharpCompilation.Create("Analysis", new[] { harnessTree!, tree }, References, Options), tree);
    }

    /// <summary>
    /// Errors and warnings in the learner's code, as JSON
    /// [{line, column, endLine, endColumn, severity, message}] with learner-relative lines.
    /// </summary>
    [JSExport]
    public static string Diagnostics(string harness, string learner, int learnerLineOffset)
    {
        var (compilation, tree) = Build(harness, learner);
        var model = compilation.GetSemanticModel(tree);
        var list = model.GetDiagnostics()
            .Where(d => d.Severity is DiagnosticSeverity.Error or DiagnosticSeverity.Warning && d.Location.SourceTree == tree)
            .OrderByDescending(d => d.Severity)
            .Select(d => (d.Location, d.Severity, Message: $"{d.Id}: {d.GetMessage()}"))
            .Concat(ReferenceComparisons.Find(model).Select(c => (c.Location, Severity: DiagnosticSeverity.Warning, c.Message)))
            .Take(MaxDiagnostics)
            .Select(d =>
            {
                var span = d.Location.GetLineSpan();
                return new Dictionary<string, object>
                {
                    ["line"] = Math.Max(span.StartLinePosition.Line + 1 - learnerLineOffset, 1),
                    ["column"] = span.StartLinePosition.Character + 1,
                    ["endLine"] = Math.Max(span.EndLinePosition.Line + 1 - learnerLineOffset, 1),
                    ["endColumn"] = span.EndLinePosition.Character + 1,
                    ["severity"] = d.Severity == DiagnosticSeverity.Error ? "error" : "warning",
                    ["message"] = d.Message,
                };
            })
            .ToList();
        return JsonSerializer.Serialize(list);
    }

    /// <summary>
    /// Completion items at a learner-relative position, as JSON [{label, kind, detail}].
    /// After a dot: the members of what's on the left. Otherwise: names in scope plus keywords.
    /// </summary>
    [JSExport]
    public static string Complete(string harness, string learner, int learnerLineOffset, int line, int column)
    {
        var (compilation, tree) = Build(harness, learner);
        var text = tree.GetText();
        int lineIndex = line - 1 + learnerLineOffset;
        if (lineIndex < 0 || lineIndex >= text.Lines.Count) return "[]";
        var textLine = text.Lines[lineIndex];
        int position = Math.Min(textLine.Start + column - 1, textLine.End);
        var model = compilation.GetSemanticModel(tree);
        var root = tree.GetRoot();

        // The token just before the caret: a dot, or a partly typed name after one.
        var token = root.FindToken(Math.Max(position - 1, 0));
        var items = new List<Dictionary<string, object>>();
        var receiver = ReceiverOf(token);
        IEnumerable<ISymbol> symbols;
        if (receiver is not null)
        {
            var target = model.GetSymbolInfo(receiver).Symbol;
            if (target is INamespaceSymbol ns)
                symbols = ns.GetMembers();
            else if (target is ITypeSymbol staticType)
                // `Math.` names a type (static members); `numbers.` names a value (instance members of its type).
                symbols = model.LookupStaticMembers(position, staticType);
            else
            {
                var type = model.GetTypeInfo(receiver).Type;
                if (type is null || type.TypeKind == TypeKind.Error) return "[]";
                symbols = model.LookupSymbols(position, type, includeReducedExtensionMethods: true).Where(s => !s.IsStatic || s is IMethodSymbol { MethodKind: MethodKind.ReducedExtension });
            }
        }
        else
        {
            symbols = model.LookupSymbols(position);
            items.AddRange(Keywords.Select(k => Item(k, "keyword", "")));
        }

        foreach (var group in symbols
            .Where(s => s.CanBeReferencedByName && !s.Name.StartsWith("__") && s is not IMethodSymbol { MethodKind: MethodKind.Constructor or MethodKind.StaticConstructor })
            .GroupBy(s => s.Name)
            .OrderBy(g => g.Key, StringComparer.Ordinal)
            .Take(MaxCompletions))
        {
            var first = group.First();
            int overloads = group.Count();
            var detail = first.ToDisplayString(SymbolDisplayFormat.MinimallyQualifiedFormat);
            if (overloads > 1) detail += $" (+{overloads - 1} overload{(overloads > 2 ? "s" : "")})";
            items.Add(Item(first.Name, KindOf(first), detail));
        }
        return JsonSerializer.Serialize(items);
    }

    static ExpressionSyntax? ReceiverOf(SyntaxToken token)
    {
        if (token.IsKind(SyntaxKind.DotToken) && token.Parent is MemberAccessExpressionSyntax dotted)
            return dotted.Expression;
        if (token.IsKind(SyntaxKind.DotToken) && token.Parent is QualifiedNameSyntax qualifiedDot)
            return qualifiedDot.Left;
        if (token.IsKind(SyntaxKind.IdentifierToken) && token.Parent is IdentifierNameSyntax name)
        {
            if (name.Parent is MemberAccessExpressionSyntax access && access.Name == name) return access.Expression;
            if (name.Parent is QualifiedNameSyntax qualified && qualified.Right == name) return qualified.Left;
        }
        return null;
    }

    static string KindOf(ISymbol s) => s switch
    {
        IMethodSymbol => "method",
        IPropertySymbol => "property",
        IFieldSymbol { IsConst: true } => "constant",
        IFieldSymbol f when f.ContainingType?.TypeKind == TypeKind.Enum => "enumMember",
        IFieldSymbol => "field",
        IEventSymbol => "event",
        ILocalSymbol or IParameterSymbol or IRangeVariableSymbol => "variable",
        INamespaceSymbol => "module",
        INamedTypeSymbol { TypeKind: TypeKind.Interface } => "interface",
        INamedTypeSymbol { TypeKind: TypeKind.Enum } => "enum",
        INamedTypeSymbol { TypeKind: TypeKind.Struct } => "struct",
        INamedTypeSymbol => "class",
        ITypeParameterSymbol => "typeParameter",
        _ => "text",
    };

    static Dictionary<string, object> Item(string label, string kind, string detail) =>
        new() { ["label"] = label, ["kind"] = kind, ["detail"] = detail };
}
