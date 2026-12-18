# Handover: SQL, Python and Java (issue #111)

Kept up to date as work lands, so another agent can carry on. Paused on 18 December 2026 at the owner's request, after Python was pushed. The spec is issue #111.

## Done

- PR #110 (merged): the owner's decisions, in `docs/decisions/2026-12-17-sql-python-java.md`.
- PR #112 and PR #114 (merged): SQL on every row-returning query lab, plus a SQL guided path. Orders per customer stays C# only.
- PR #115 (merged): the open-source licences page at `/licences`.
- PR #118 (open, squash auto-merge on): Python on all 45 algorithm challenges (Rainwater between bars, added on main by PR #116, included), running on self-hosted Pyodide in a warm runner worker. Decision: `docs/decisions/2026-12-18-python.md`. If CI fails, fix it on branch `claude/python-179755208016606`.

## Not started: Java

- The plan is teavm-javac (OpenJDK javac plus TeaVM, compiled to WebAssembly GC). The owner approved patching its loader, because `compiler.wasm-runtime.js` calls `new Function`, so the runner's CSP can stay unchanged. Browsers without WebAssembly GC get an "it's time to upgrade" message. Java gets a text label only, with no logo.
- The binaries come from teavm.org/playground. That host isn't on this environment's network allowlist. The npm package `@browserrun/java` 0.1.0 repackages the same files and is reachable, but one person maintains it. Before using it, verify its files against teavm-javac's SHA256SUMS, or add teavm.org to the allowlist and fetch them from there.
- The licences page must link to the javac source (GPL-2.0 with the Classpath exception), at the OpenJDK revision pinned in teavm-javac's `gradle.properties`.
- TeaVM has no JSON parser, so the harness needs its own reader for case arguments.
- Follow the Python pattern: a protocol language, a runner worker, starters, a checker path, a reference for every algorithm challenge, e2e tests (including the reference sweep), docs and a decision file.
