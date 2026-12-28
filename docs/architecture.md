# Architecture

The map to read before changing code. What the product should do is in `docs/brief/` and `docs/decisions/`; this file only says where things live and how they connect.

## The two sites

```
app  (kata-cache.com)                     runner  (run.kata-cache.com)
apps/web: catalogue, editor, judge,  ──▶  apps/runner: one page in a hidden iframe,
progress in IndexedDB                ◀──  one Web Worker per language runs the code
          MessageChannel, validated by packages/contracts
```

Both are static sites; nothing runs on a server. The runner is on another origin so learner code can't read the app's storage (`docs/decisions/2026-12-15-runner-subdomain-and-analytics.md`). **Grading happens only in the app**: the runner reports what each case returned, and the app's judge decides pass or fail.

## Packages

| Path | Owns | Runs in |
|---|---|---|
| `packages/contracts` | Every message between app, runner frame and workers, with a parser for each (`parse*`). The trust boundary. | app, runner |
| `packages/judge` | The challenge schema (`challenge.ts`), value types, grading (`judgeSuite`), starters, tests written as code (`scripts.ts`), and the per-language harness generators (`csharp.ts`, `java.ts`, `python.ts`, `query.ts`) | app, content build |
| `packages/js-exec` | Runs one JavaScript case in a fresh QuickJS runtime. `script.ts` adds the pretend clock for cases that are code | runner worker, Node checker |
| `packages/sql-exec` | Runs one SQL case against a fresh seeded sql.js database | runner worker, Node checker |
| `packages/content` | Loads `challenges/`, checks them (`npm run challenge:check`), builds `/content/*.json` packs for the app | Node only |
| `src/dotnet/CSharpRunner` | .NET + Roslyn compiled to WebAssembly: compiles and runs C# in the runner's C# worker | runner |
| `src/dotnet/CSharpAnalysis` | Roslyn completions and diagnostics for the C# editor | app (editor worker) |
| `src/dotnet/Shared` | C# compiled into both: the check for collections compared by reference | app, runner |
| `apps/runner` | `main.ts`: the frame. Handshake, worker lifetimes (the `RUNTIMES` table), watchdogs, validating worker output. `*-worker.ts`: one worker per language. | runner |
| `apps/web` | The Vue app | app |
| `challenges/` | Content: one folder per challenge (`docs/authoring.md`) | content build |
| `scripts/` | Build, serve and deploy helpers (headers, SEO pages, licences, screenshots) | Node |

## Inside `apps/web/src`

| Folder | What |
|---|---|
| `views/` | One component per route (`router.ts`). `SolveView` is the workspace; its title row is `components/SolveHeader.vue`. |
| `components/` | Pieces of the views. `query/` is the query-lab data views. |
| `workspace/` | The workspace's logic without UI: `useRun` (the run state machine: compile, send to the runner, grade, save), `useDraft` (autosave), `useLayout` (saved splits and line wrap), `useElapsed`, run status text, the tutorial, function style |
| `runner/` | Starting the runner iframe and talking to it (`session.ts`, `connection.ts`) |
| `editor/` | Monaco (`CodeEditor`), the phone editor (`PlainEditor`), C# language features, Java suggestions (`java.ts`, and `java/`, which reads the code and works out types) |
| `content/` | Fetching the content packs, languages, topics, guided paths |
| `storage/` | IndexedDB (`db.ts`): drafts, attempts, progress, settings, backups |
| `shell/` | App chrome: quick search, streak, last opened |

## One run, end to end

1. `SolveView` calls `useRun().run()` (`workspace/useRun.ts`).
2. JavaScript and TypeScript are type-checked and emitted in the app by Monaco (on phones too, without its editor). A type puzzle ends here: Monaco's TypeScript worker marks its cases (`checkTypes` in `editor/monaco.ts`), and the runner isn't used. C#, Java and Python go as source with a generated harness from `packages/judge`. SQL goes with the lab's model.
3. `runner/session.ts` sends an `execute` request over the MessagePort.
4. The frame (`apps/runner/src/main.ts`) picks or starts the language's worker from `RUNTIMES`, arms a watchdog, and forwards the request.
5. The worker runs each case and posts `caseResult` messages. C#, Java and Python first post `runStage` messages while they load and compile (`STAGED_LANGUAGES`); C# may add `compileWarnings`.
6. The frame validates every worker message (`parseExecutionEvent`) before passing it on; the app validates again.
7. `useRun` grades with `judgeSuite` and saves the attempt in IndexedDB.

## Where a language lives

Adding or changing a language touches:

- `packages/judge/src/challenge.ts`: `LANGUAGES`
- `packages/judge`: its starter (`starters.ts`) and, unless it runs as JavaScript, its harness generator
- `packages/contracts/src/execution.ts`: `ExecLanguage`, and `STAGED_LANGUAGES` if its worker reports load stages
- `apps/runner/src/main.ts`: its entry in `RUNTIMES`, and a `*-worker.ts`
- `apps/web/src/workspace/useRun.ts`: how its program is prepared
- `apps/web/src/content/languages.ts`: its name, its place in `LANGUAGE_ORDER`, its `LANGUAGE_TRAITS` (file extension, indent, what the phone editor lacks), and how it spells names (`nameIn`, `callIn`, `constructorIn`)
- C#-only features that check `language === 'csharp'` directly: usings and banned namespaces, live analysis in the editor, and its load stages in the results panel
- Java-only: the editor's suggestions, listed at build time from the compiler's class library (`scripts/java-api.ts`)
- `packages/content`: how the checker runs its reference solution

## Tests

Unit and component tests (Vitest) sit beside the code. e2e (`e2e/`, Playwright) runs against the production build with the deployed headers. `AGENTS.md` lists every check.
