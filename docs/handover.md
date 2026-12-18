# Handover: SQL, Python and Java (issue #111)

Updated with every push, so another agent can carry on. The spec is issue #111. The owner's decisions are in `docs/decisions/2026-12-17-sql-python-java.md`.

## Done (on main)

- SQL on every row-returning query lab (#112, #114). Orders per customer stays C# only. The SQL guided path was removed at the owner's request, and SQL learners see no EF Core wording (`docs/decisions/2026-12-18-sql-wording-no-sql-path.md`).
- The open-source licences page at `/licences` (#115).
- Python on all 45 algorithm challenges, the tutorial included (#117). Decision: `docs/decisions/2026-12-18-python.md`. #118 was a second Python implementation, closed as superseded.

## In progress: Java (branch `claude/java-17975541678769`)

Built so far (lint, typecheck and unit tests pass):

- `scripts/java-runtime.ts`: takes the four teavm-javac files from the npm repack `@browserrun/java` 0.1.0 (a runner dependency, pinned exactly), checks their SHA-256, patches the loader so it needs no `new Function` or `eval` (the runner CSP stays unchanged), and serves them at `/assets/java-0.1.0/`. `.bin` gets a MIME type in `scripts/swa-config.ts`. The owner approved running these files; still check them against teavm.org before shipping (teavm.org is blocked in the cloud sandbox).
- `apps/runner/src/java-worker.ts`: a warm worker. It compiles `Solution.java` (the learner's code) plus `Main.java` (the harness), generates WebAssembly with TeaVM, then runs each case in a fresh instance. The report goes to stderr behind a random token.
- `packages/judge/src/java.ts`: `javaStarter` and `javaHarness` (its own JSON reader, ListNode and TreeNode, class challenges). TeaVM lacks `getClass()` and `Throwable.getMessage()`, so the harness avoids them.
- The protocol has a `java` language and stage. App wiring: language order JS, TS, Python, SQL, C#, Java; a text badge; Monaco; "Loading Java…"; a WebAssembly GC check that says it's time to upgrade (`apps/web/src/runner/wasmGc.ts`).
- All 45 algorithm challenges list `java` and have a `reference/solution.java`. The scaffold writes one too.
- `e2e/algorithm-runtimes.spec.ts` runs every Java reference in Chromium under the deployed CSP (all pass, about 1.5 minutes), plus a probe for compile errors, exceptions with output, a timeout and a restart.
- TeaVM quirks found: its classlib has no `Integer::sum`, no `Map.Entry`, no `getClass()` and no `Throwable.getMessage()`. TeaVM emits invalid WebAssembly for a method that can never return (`while (true) {}` with no return). The worker checks with `WebAssembly.validate` and shows a compile error that explains it.

Next:

1. Run the full checks (`npm run lint`, `typecheck`, `npx vitest run`, the whole e2e suite) and fix anything that lists languages, such as `e2e/introduction.spec.ts`, which could add Java.
2. Check the intro example compiles (TeaVM may lack `Arrays.stream`): `apps/web/src/workspace/introduction.ts`.
3. Licences entry linking the javac source (GPL-2.0 with the Classpath exception, at the OpenJDK revision in teavm-javac's `gradle.properties`); decision file `docs/decisions/2026-12-18-java.md` (main.ts refers to it); `docs/authoring.md` (Java references, and the TeaVM classlib gaps above).
4. Check the four files against teavm.org (blocked in the cloud sandbox).
5. Then review PR #120 against `CODING_STANDARDS.md` and turn on squash auto-merge. It stays off until then.

Scratch harness used in the spike: compile and run a reference in Node with `node --disallow-code-generation-from-strings`, loading the patched loader and `javaHarness` from `packages/judge`.
