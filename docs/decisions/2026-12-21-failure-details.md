# 21 December 2026: say where a wrong answer differs

The owner asked for failures that explain more, "a bit like NUnit does", after a C# solution failed because it compared two `List<char>` with `==`. Learners write no asserts, so copying NUnit's wording would add nothing. Two things were agreed instead, under the rule that a feature must be both useful and reliable.

- **A wrong answer says where it differs,** in every language: the first index, row or column that is wrong, what is missing or extra, or that the items are right but in the wrong order. The judge works it out from the two values (`packages/judge/src/difference.ts`). It states facts about them and never guesses at the cause. Single numbers and booleans, empty answers and unrelated texts get no such line, because it would only repeat Expected and Your result.
- **C# warns when `==` or `!=` compares two collections by reference.** C# compiles this without a word, and it's almost never meant. The warning is a squiggle in the editor and, when a test fails, a note above the tests with a link to the line, which also reaches phones, where the editor has no squiggles. One rule (`src/dotnet/Shared/ReferenceComparisons.cs`) is compiled into both.
- **The rule stays narrow to avoid false alarms.** Null checks, types with their own `==`, and classes that aren't collections (list and tree nodes, where comparing references is often the point) are never flagged. It names `SequenceEqual` or `SetEquals` only where that would give the right answer: not for nested collections, whose inner lists would be compared by reference again.
- **A warning never affects the score,** and doesn't show in the results when every test passes.

Trade-off: `a.Equals(b)` on collections has the same trap and isn't flagged yet. Line numbers for exceptions were left out: the C# runner emits no debug symbols, and whether .NET in the browser would resolve them is unproven.
