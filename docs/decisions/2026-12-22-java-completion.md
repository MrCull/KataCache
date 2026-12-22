# 22 December 2026: method suggestions in the Java editor

The Java editor suggests members after a dot or `::`, and otherwise the names in scope, Java's classes and keywords. Before this it only repeated words already in the file.

- **The list comes from the compiler's own class library.** `scripts/java-api.ts` reads `compile-classlib-teavm.bin`, the library learners' code is compiled against, when the app is built. TeaVM's library is smaller than the JDK's (no `getMessage()`, `Integer.sum` or `Map.Entry`), so a JDK list would suggest code that doesn't compile. It covers `java.lang`, `java.util` (with `function`, `stream`, `concurrent` and `regex`) and `java.math`, and adds about 34 KB gzipped with the code that uses it, loaded only with a Java editor.
- **Types are worked out in the page**, in `apps/web/src/editor/java/`: a tolerant reader for half-typed code, and enough of Java's type rules for generics, `var`, lambdas, streams and the learner's own classes. We didn't use javac: it isn't on the app's origin (4 MB, WebAssembly GC only), and it gives no types for code that doesn't parse, which is what code looks like while someone types a dot.
- **When it can't tell the type, it suggests nothing.** A wrong suggestion is worse than none.
- **No live error underlining for Java.** Errors still come from the compiler on Run tests. Names that aren't imported aren't suggested.
- **The phone editor has no suggestions**, as for C#.

Evidence, checked against teavm-javac on this date: all 4,224 members it would accept a check for exist in the compiler (it crashes on a few, on annotation types such as `Override` and on `Package.getName`). Of 106 hand-written snippets, the inferred type matched javac's in 103; the others were a differently worded match (2) and a snippet that doesn't compile (1). Every member used in the 44 Java references is suggested where it's used, which `complete.test.ts` keeps checking.

Trade-off: this is our own model of Java's type rules, so rare constructs give no suggestions where a full IDE would.
