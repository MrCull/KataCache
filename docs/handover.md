# Handover: SQL, Python and Java (issue #111)

Updated with every push, so another agent can carry on. The spec is issue #111. The owner's decisions are in `docs/decisions/2026-12-17-sql-python-java.md`.

## Done (on main)

- SQL on every row-returning query lab, plus a SQL guided path (#112, #114). Orders per customer stays C# only.
- The open-source licences page at `/licences` (#115).
- Python on all 45 algorithm challenges, the tutorial included (#117). Decision: `docs/decisions/2026-12-18-python.md`. #118 was a second Python implementation, closed as superseded.

## In progress: Java (branch `claude/java-17975541678769`)

Built so far (lint, typecheck and unit tests pass):

- `scripts/java-runtime.ts`: takes the four teavm-javac files from the npm repack `@browserrun/java` 0.1.0 (a runner dependency, pinned exactly), checks their SHA-256, patches the loader so it needs no `new Function` or `eval` (the runner CSP stays unchanged), and serves them at `/assets/java-0.1.0/`. `.bin` gets a MIME type in `scripts/swa-config.ts`. The owner approved running these files; still check them against teavm.org before shipping (teavm.org is blocked in the cloud sandbox).
- `apps/runner/src/java-worker.ts`: a warm worker. It compiles `Solution.java` (the learner's code) plus `Main.java` (the harness), generates WebAssembly with TeaVM, then runs each case in a fresh instance. The report goes to stderr behind a random token.
- `packages/judge/src/java.ts`: `javaStarter` and `javaHarness` (its own JSON reader, ListNode and TreeNode, class challenges). TeaVM lacks `getClass()` and `Throwable.getMessage()`, so the harness avoids them.
- The protocol has a `java` language and stage. App wiring: language order JS, TS, Python, SQL, C#, Java; a text badge; Monaco; "Loading Java…"; a WebAssembly GC check that says it's time to upgrade (`apps/web/src/runner/wasmGc.ts`).
- References written and checked in Node: pair-sum, lru-cache, merge-sorted-lists, level-traversal. No challenge lists `java` yet.

Next:

1. `npm run build`, then try Java in Chromium e2e under the runner CSP.
2. Java references for the other 41 algorithm challenges, then add `java` to each `challenge.json` and to the scaffold.
3. Add Java to the reference e2e tests (see how #117 did Python) and an e2e spec for the starter, a compile error and a timeout.
4. Check the intro example compiles (TeaVM may lack `Arrays.stream`).
5. Licences entry for javac source; decision file `docs/decisions/2026-12-18-java.md` (main.ts refers to it); `docs/authoring.md`.

Scratch harness used in the spike: compile and run a reference in Node with `node --disallow-code-generation-from-strings`, loading the patched loader and `javaHarness` from `packages/judge`.
