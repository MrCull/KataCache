using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;

/// <summary>
/// Finds <c>==</c> and <c>!=</c> between two collections where C# compares references, not contents.
/// Roslyn itself says nothing about these. Compiled into both the editor's analysis and the runner, so
/// the squiggle and the note beside failed tests always agree.
/// Types with their own <c>==</c> (string, ImmutableArray) and null checks are left alone, and so are
/// classes that aren't collections: comparing nodes by reference is often the point.
/// </summary>
static class ReferenceComparisons
{
    public static IEnumerable<(Location Location, string Message)> Find(SemanticModel model)
    {
        foreach (var node in model.SyntaxTree.GetRoot().DescendantNodes().OfType<BinaryExpressionSyntax>())
        {
            bool equals = node.IsKind(SyntaxKind.EqualsExpression);
            if (!equals && !node.IsKind(SyntaxKind.NotEqualsExpression)) continue;
            // The built-in reference comparison is object's; any operator a type defines belongs to that type.
            if (model.GetSymbolInfo(node).Symbol is not IMethodSymbol { MethodKind: MethodKind.BuiltinOperator, ContainingType.SpecialType: SpecialType.System_Object }) continue;
            if (CollectionType(model, node.Left) is not { } left || CollectionType(model, node.Right) is not { } right) continue;

            var name = left.WithNullableAnnotation(NullableAnnotation.None).ToDisplayString(SymbolDisplayFormat.MinimallyQualifiedFormat);
            var message = $"{node.OperatorToken.Text} on {name} checks whether both sides are {(equals ? "the same object" : "different objects")}, not whether their contents {(equals ? "match" : "differ")}.";
            yield return (node.GetLocation(), message + Advice(left, right));
        }
    }

    /// <summary>The expression's type if it's a collection. Null for anything else, including a null literal.</summary>
    static ITypeSymbol? CollectionType(SemanticModel model, ExpressionSyntax side)
    {
        if (model.GetConstantValue(side).HasValue) return null;
        var type = model.GetTypeInfo(side).Type;
        return type is not null && WithInterfaces(type).Any(t => t.SpecialType == SpecialType.System_Collections_IEnumerable) ? type : null;
    }

    /// <summary>Names a method that compares contents, only where it would give the right answer.</summary>
    static string Advice(ITypeSymbol left, ITypeSymbol right)
    {
        // Sets and dictionaries have no order to compare in.
        if (Implements(left, "ISet") && Implements(right, "ISet")) return " To compare contents, use SetEquals.";
        if (new[] { left, right }.Any(t => Implements(t, "ISet") || Implements(t, "IDictionary") || Implements(t, "IReadOnlyDictionary"))) return "";
        // SequenceEqual compares elements with Equals, which for inner collections is a reference comparison again.
        var elements = new[] { left, right }.Select(ElementType).ToArray();
        if (elements.Any(e => e is null || (e.SpecialType != SpecialType.System_String && WithInterfaces(e).Any(t => t.SpecialType == SpecialType.System_Collections_IEnumerable)))) return "";
        return " To compare contents, use SequenceEqual (it needs using System.Linq).";
    }

    static ITypeSymbol? ElementType(ITypeSymbol type) =>
        WithInterfaces(type).OfType<INamedTypeSymbol>().FirstOrDefault(t => t.OriginalDefinition.SpecialType == SpecialType.System_Collections_Generic_IEnumerable_T)?.TypeArguments[0];

    static bool Implements(ITypeSymbol type, string name) =>
        WithInterfaces(type).Any(t => t.Name == name && t.ContainingNamespace?.ToDisplayString() == "System.Collections.Generic");

    static IEnumerable<ITypeSymbol> WithInterfaces(ITypeSymbol type) => type.AllInterfaces.Prepend(type);
}
