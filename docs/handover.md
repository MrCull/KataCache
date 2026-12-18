# Handover: SQL, Python and Java (issue #111)

Updated with every push, so another agent can carry on. The spec is issue #111. The owner's decisions are in `docs/decisions/2026-12-17-sql-python-java.md`.

## Done (on main)

- SQL on every row-returning query lab (#112, #114). Orders per customer stays C# only. The SQL guided path was removed at the owner's request, and SQL learners see no EF Core wording (`docs/decisions/2026-12-18-sql-wording-no-sql-path.md`).
- The open-source licences page at `/licences` (#115).
- Python on all 45 algorithm challenges, the tutorial included (#117). Decision: `docs/decisions/2026-12-18-python.md`. #118 was a second Python implementation, closed as superseded.

## In progress: Java

- Plan: teavm-javac (OpenJDK javac plus TeaVM, compiled to WebAssembly GC). The owner approved patching its loader, because `compiler.wasm-runtime.js` calls `new Function`, so the runner's CSP can stay unchanged. Browsers without WebAssembly GC get an "it's time to upgrade" message. Java gets a text label only, with no logo.
- Binaries: teavm.org/playground publishes them. That host isn't on the cloud environment's allowlist (an allowlist change has been requested). The npm package `@browserrun/java` 0.1.0 repackages the same four files; its SHA256SUMS are in the sandrun repository. Check the files against teavm.org before shipping.
- The licences page must link to the javac source (GPL-2.0 with the Classpath exception), at the OpenJDK revision pinned in teavm-javac's `gradle.properties`.
- TeaVM has no JSON parser, so the harness needs its own reader for case arguments.
- Follow the Python pattern on main: a protocol language, a runner worker, starters, references for every algorithm challenge, browser tests for all references, docs and a decision file.
