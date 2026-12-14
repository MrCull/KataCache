# Decisions

Agreed at kickoff on 12 December 2026. The project brief (spec pack v3) remains the base specification; these decisions pin or override it. Add new entries at the bottom with a date, the trade-off and the evidence.

## Product

- **Name:** KataCache. It appears only in `apps/web/src/config.ts`. Routes, storage keys and package names (`@practice/*`) stay brand-neutral so a rename never loses saved work.
- **Licence:** MIT for code and original challenge content.
- **Analytics:** none. Nothing leaves the learner's device.
- **Phones:** browsing, reading and a plain textarea editor with Run, Submit and drafts. Full completion is desktop-only. *Revisit later.*
- **EF Core:** high priority. If relational EF can't run in the browser, ship clearly labelled LINQ-to-Objects exercises, keep EF as the next fix and document the failure. The launch doesn't wait for it.

## Stack

- Vue 3, TypeScript, Vite and Vue Router. Plain CSS variables provide light, dark and high-contrast themes, with no component library.
- npm workspaces. Node 26 LTS is tooling only; nothing runs on a server in production.
- TypeScript is pinned to 6.0 because `vue-tsc` 3.4 can't drive the native TypeScript 7 compiler yet (`ERR_PACKAGE_PATH_NOT_EXPORTED: ./lib/tsc`). Retry when vue-tsc supports 7.
- Tests: Vitest for unit tests. Playwright runs the production build in Chromium, Firefox and WebKit on every PR, served by `scripts/serve-dist.mjs` with the exact headers that get deployed. Real Safari is checked by hand before releases.

## Hosting

- There are two Azure Static Web Apps on the free tier:
  - **app** on `kata-cache.com`, the primary address, with `www` redirecting to it. Make the apex the SWA *default domain* so other hostnames redirect.
  - **runner** on its default `*.azurestaticapps.net` hostname. `azurestaticapps.net` is on the Public Suffix List, so the runner is a different *site*. That keeps it in a separate browser process and storage partition from the app.
- Cloudflare provides DNS only (grey cloud).
- One workflow tests, then deploys the **runner first, then the app**. The app is built with the deployed runner's origin, and the runner's `frame-ancestors` lists only the app.
- PR previews deploy both sites for owner PRs. Preview runners accept `https://*.azurestaticapps.net` as a parent, while production stays exact. Fork PRs get CI only.
- Claude opens PRs and the owner merges.

## Content

- Claude writes the challenges: first the brief's recommended ten, then batches of about five per PR, with every reference solution verified in CI.
- Material is reused only under MIT or CC-BY (e.g. Exercism problem-specifications), with provenance and `THIRD-PARTY-NOTICES`. Nothing is copied from LeetCode, NeetCode, HackerRank or similar sites.

## Order of work

1. Static shell: two origins, versioned handshake, rejection of a stranger or the wrong protocol, deep links and refresh, SWA configs, CI. *(PR 1)*
2. C# Pair sum, once the .NET hosts are reachable from the agent workspace, then JS/TS.
3. Semantic completion, plus Stop and recovery.
4. EF feasibility test.
5. Offline.

Then the first ten challenges, then batches.

## 12 December 2026, afternoon

- **Claude merges its own PRs** once the work is done and CI is green.
- **JS/TS first.** JavaScript and TypeScript Pair sum ship before C#, because QuickJS comes from npm and the agent workspace can't reach .NET yet. C# plugs into the same runner protocol, judge and storage.
- **TypeScript is checked and emitted in the app**, by Monaco's TS worker (TypeScript 5.9.3, bundled with Monaco 0.58). Only plain JavaScript crosses into the runner. The content checker uses the repo's TypeScript 6.0 with the same strict options. Analysis never executes code.
- **Inline styles allowed in the app's CSP** (`style-src 'self' 'unsafe-inline'`), because Monaco creates styles at runtime. `script-src`, `img-src`, `font-src` and `connect-src` stay `'self'`, so injected CSS can't send data anywhere else. The runner's CSP is unchanged.
- **The default language is JavaScript** until C# is runnable. The brief's default of C# applies once C# works. *(C# became the default on 13 December 2026, and JavaScript again on 14 December 2026.)*
- **Phones** get Problem and Code tabs and a plain editor. JS runs as typed; TypeScript needs the desktop editor for type checks.
- **`npm audit`** reports DOMPurify via monaco-editor. Monaco vendors its own copy and never uses the affected `SAFE_FOR_TEMPLATES` mode. Re-check on each Monaco upgrade.

## 12 December 2026, evening: agent environment

- **Guardrails:** ESLint (flat config with typescript-eslint and the Vue rules) runs in CI and in a pre-commit hook (husky + lint-staged, then typecheck). Unit tests fail on `console.error`/`warn`. Every e2e test fails on page console errors or CSP violations unless it opts out. e2e refuses to run against a stale build.
- **The deploy gate** is a job that decides up front whether to deploy, so a skipped deploy shows as skipped. Deploys now also build the challenge content. They didn't before, so the first real deploy would have shipped an empty catalogue.
- **The brief** is archived in `docs/brief/` so it versions with the code.

## 13 December 2026: warm C# worker

- **The C# worker stays warm between runs**, instead of the brief's disposable worker per run (`04-runtime.md` step 2). Loading .NET and Roslyn took about 4.5 s on every run. Each run still compiles into a fresh assembly, so the learner's statics start clean. Process-wide state the learner changes (for example `CultureInfo.CurrentCulture` or environment variables) can carry into their next run. The runner replaces the worker on Stop, a timeout or any failure, and after 25 runs, because loaded assemblies are never unloaded. JS/TS workers stay disposable per run.

## 13 December 2026: C# is the default language

- C# runs from the solve page (PR 18), so new visitors now open challenges in C#, as the brief asks. After a learner runs code, the catalogue opens challenges in their last language. Phones default to C# too; the first C# run there downloads .NET and Roslyn, a large download, so revisit with the phone experience.

## 13 December 2026: function style toggle

- **The solve page has a function style toggle**, asked for by the owner. JavaScript and TypeScript switch between `export function f(…) {…}` and `export const f = (…) => {…}`. C# switches between a block-bodied method and an expression-bodied one (`public T F(…) => …;`), which is the idiomatic C# "lambda" for a member and keeps recursion and the harness call unchanged. A `Func<…>` field was rejected: a field initialiser can't call itself, so recursive solutions would break. Styles are listed per language in `FUNCTION_STYLES` (`packages/judge/src/starters.ts`), so a future language adds its own.
- **Conversion is offered only when it keeps the code's meaning.** An untouched starter swaps for the other starter. Otherwise the entry point is rewritten in place (JS/TS: not when the body uses `this` or `arguments`; C#: only a single `return` or `throw`, with no comments). Anything else asks before replacing the code with the starter. The last choice per language is saved on the device and used for new starters and Reset.
- **No harness change.** The JS runner reads the export by name and the C# harness calls `new Solution().F(…)`, both indifferent to the style. `challenge:check` runs every JS/TS reference converted to an arrow function, `challenge:check:csharp` compiles both C# starters, and e2e runs an expression-bodied C# solution in the browser runner.

## 13 December 2026: faster CI

PRs took about 5 minutes to go green and 7 to 8 minutes including the preview deploy, all in one serial `test` job.

- **Parallel jobs.** `checks` (lint, typecheck, unit tests, challenge check), one `e2e` job per browser and `csharp` run side by side. Each runner has 4 vCPUs and Playwright uses 2 workers, so three browser jobs run e2e about three times as wide. A small `test` job aggregates `checks` and `e2e`, so the ruleset's required `test` and `csharp` checks are unchanged.
- **All three browsers still run on every PR.** In parallel they cost no extra wall time, and WebKit and Firefox have caught real bugs, so nothing was cut.
- **Caching.** The published C# builds (`apps/runner/public/dotnet`, and since the IntelliSense PR `apps/web/public/dotnet`) are cached by a hash of `src/dotnet/**` and `scripts/build-dotnet.mjs` (`.github/actions/dotnet-runner`), which skips the ~45 s .NET publish and the SDK install. A new 11.0.x patch SDK is picked up only when those files change; bump the key's SDK line to force a rebuild. Playwright browsers are cached per browser and version; their system packages are still installed each run.
- **PR previews deploy beside the tests**, not after them, and reuse the cached C# runner. They are throwaway sites, so an untested preview is acceptable. Production still deploys only after `test` and `csharp` pass. The deploy steps live in the reusable `.github/workflows/deploy.yml`.
- **Not done:** path filters for docs-only PRs (rare here, and a filter job would delay every other PR), and Chromium-only PRs (no time saved once browsers run in parallel).

## 13 December 2026: C# IntelliSense on the app origin

- **Live C# diagnostics and completion** come from Roslyn in a worker on the app origin (`src/dotnet/CSharpAnalysis`, `apps/web/src/editor/cs-analysis.worker.ts`), as the brief asks. It only analyses: it has no emit, load or run path. Completion uses Roslyn's semantic model directly (members after a dot, including LINQ extension methods; names in scope and keywords otherwise) rather than the heavier Roslyn Features/Workspaces completion service.
- **The app's CSP adds `'wasm-unsafe-eval'`** to `script-src` so .NET WebAssembly can start there. It allows compiling WebAssembly only, not JavaScript `eval`. The runner already had it.
- The app now also serves a .NET build (about the same size as the runner's), loaded only when a C# editor opens.

## 13 December 2026: warm-up challenges

- **A `warm-up` difficulty sorts before `easy`**, asked for by the owner so newcomers can learn the site (reading the problem, the editor, Run examples, Submit) on something trivial. The catalogue sorts by difficulty then title, so a new level was the simplest way to put these first; it also gets its own filter option and badge. The first three, in catalogue order, are Add up two numbers, Biggest value and Reverse a string.
## 13 December 2026: completion stats

- **A passing Submit shows a completion panel** (owner request): time, example runs, submits, language and personal best, plus **Next challenge**, which opens the next challenge in catalogue order (difficulty, then title, as the catalogue lists them) that offers the same language. After the last one it links back to the catalogue. This fills the brief's "After success" row (`03-interface.md`).
- **Time is active time**, not wall-clock time. It adds up the gaps between the learner's actions on that challenge and language (opening it, edits, runs, submits) and leaves out any gap over 5 minutes. Wall-clock time from first opening would report "3 days" for a learner who came back after a weekend; first-keystroke time would ignore reading the problem. Reading counts when the learner starts typing within 5 minutes.
- **A solve runs from the first visit, or the last Reset, to the first pass.** The pass freezes the counters, so resubmitting solved code shows the same stats and can't set a 2-second personal best. Reset starts a fresh timed solve. The fastest solve is kept on the progress record (`fastestSolveMs`).
- **Storage:** a new `activity` store keyed like drafts (schema version 2), updated in the same transaction as the attempt and progress on submit. Everything stays on the device. No speed is compared across devices or people (`07-progress.md`).

## 13 December 2026: C# usings and packages

- **Learners write their own `using` lines, and nothing is imported implicitly.** The C# starter opens with a visible `using System;`. Usings at the top of the learner's code are kept outside the Solution class when it compiles (`packages/judge/src/usings.ts`), so learner lines keep their numbers. Before this, `System`, `Collections.Generic`, `Linq` and `Text` were added out of sight and a learner's own `using` failed to compile. The owner chose visible over implicit so the code reads like a normal C# file.
- **Adding a using is one click:** an "Add using" menu above the editor (desktop and phone) lists common .NET namespaces, Ctrl+. on a known type or LINQ method offers its using, and a "not found" compile error has an "Add using" button. Ctrl+. and the button map names to namespaces with a fixed table (`usings.ts`). The Roslyn analysis worker could take this over later.
- **No NuGet or third-party packages, and no JS/TS imports.** The full .NET base library is already referenced, which covers LINQ, `PriorityQueue`, immutable collections, `Regex` and `BigInteger`. The owner ruled out MoreLINQ and System.Interactive: they add download size and make some katas one-liners.
- **A challenge can ban namespaces** with `bannedNamespaces` in `challenge.json`, for example `System.Linq` for "implement it yourself". The ban shows as a Rules line under the title, greys the namespace out in the menu, and a run that uses it fails with a plain message before compiling. It's a text check, a guard against mistakes rather than a sandbox.
- **Reference solutions write their own usings**, like a learner. CI compiles each one in its own file with implicit usings off.
- **Saved drafts:** IndexedDB schema 3 writes the four usings that old C# drafts relied on at their top, once, so they keep compiling. Past attempts are left as they were.

## 14 December 2026: EF Core runs in the browser (step 4)

- **The feasibility test passed.** EF Core 11.0.1 with `Microsoft.EntityFrameworkCore.Sqlite` runs in the runner's .NET WebAssembly worker, against an in-memory SQLite database, with learner code compiled by Roslyn at run time. SQLite is linked statically into `dotnet.native.wasm` from SQLitePCLRaw's `browser-wasm` `e_sqlite3.a` (`WasmBuildNative`), so the brief's first option worked and no separate WASM SQLite provider is needed. A browser test (`e2e/runner-csharp.spec.ts`, harness in `e2e/fixtures/efcore/`) runs the brief's worked example, Highest spending customers, on dataset A through the real runner: the right rows with ties broken by ID, `EntityQueryProvider`, one captured `SELECT` with `GROUP BY` and `LIMIT`. It also shows the grader can catch the brief's failure cases: `ToList()` before grouping returns `EnumerableQuery`, and `PRAGMA query_only` makes a write throw.
- **Cost, runner only.** Every C# load grows by 7.0 MB uncompressed (42.0 → 49.0 MB of `_framework`, 11.7 → 13.7 MB brotli): five EF assemblies, their `Microsoft.Extensions` dependencies, SQLitePCLRaw, and 0.85 MB more native code. Query labs also fetch 5.9 MB of EF reference assemblies to compile against, once per warm worker (`refs/efcore.json`, loaded only when a request sets `csharp.efCore`). The app's IntelliSense build is unchanged. The first query in a fresh worker takes about 0.9 s (EF builds its model); later ones about 30 ms.
- **Not done yet:** lazy-loading the EF assemblies so other C# challenges skip them. The WebAssembly runtime can (`loadLazyAssembly`), but only Blazor's SDK exposes the build switch for it. Revisit if load time becomes a complaint.
- **Builds need the `wasm-tools` workload** (Emscripten) to relink .NET. `scripts/install-dotnet.sh` and the CI `dotnet-runner` action install it from nuget.org; `build:dotnet` stops with a clear message without it.
- **Next:** the first real lab (Highest spending customers, datasets A to D, the three named checks from `05-query-labs.md`) with a reviewed `shop-v1` model, so plan B (LINQ-to-Objects exercises) isn't needed.
- C# runs from the solve page (PR 18), so new visitors now open challenges in C#, as the brief asks. After a learner runs code, the catalogue opens challenges in their last language. Phones default to C# too; the first C# run there downloads .NET and Roslyn, a large download, so revisit with the phone experience. *(Reversed on 14 December 2026.)*

## 14 December 2026: JavaScript is the default language again

- **New visitors open challenges in JavaScript, on desktop and phones**, asked for by the owner before sharing the site with friends. This reverses the 13 December C# default and the brief's C# default. JavaScript starts at once, while the first C# run downloads .NET and Roslyn, and most visitors can read JavaScript. The language a learner last opened still wins, so C# learners keep C#. A challenge without JavaScript opens in its first listed language.

## 14 December 2026: Report a problem

- **Each solve page has a "Report a problem" button** that opens a prefilled GitHub issue on `MrCull/KataCache`, asked for by the owner before sharing the site with friends. It fills in the challenge id, revision, language, build and the first failing case from the visible results. The learner's code goes in only when they tick "Include my code".
- **Nothing is sent by the site.** The button opens a dialog, and the issue is a plain link the learner follows, checks and submits on GitHub themselves, so "no analytics, nothing leaves the device" still holds. A dialog keeps the page from moving. Values and code are cut so the link stays within the length GitHub accepts. Reporters need a GitHub account; a form without one would need a server.

## 14 December 2026: progress backups and persistent storage

Asked for by the owner before sharing the site. Safari deletes a site's storage after 7 days of use without a visit, which would wipe a friend's progress.

- **A Progress page** (`/progress`, in the header) exports everything the learner owns (drafts, attempts, progress, activity, settings) as one versioned JSON file, and imports it again in any browser. It also says whether the browser has agreed to keep the data.
- **The site asks for persistent storage** (`navigator.storage.persist()`) when a challenge or the Progress page opens, as before. When the browser refuses, a short "This browser may clear your saved work. Back it up" line appears at the very bottom of every page, below the content, so nothing moves. Chrome refuses quietly for sites it hasn't seen much, so friends will often see it. That is accurate, and it points at the fix.
- **An import only adds.** New drafts, attempts, activity and settings are added; where this browser already has a draft or setting, its own stays. Progress keeps the better of the two (best score, first pass, fastest solve). This departs from the brief (`07-progress.md`) in three places, to keep a first version small: there are no conflict copies of differing drafts (this browser's draft wins and the confirm message says how many), progress records are imported rather than recomputed from attempts (attempts are pruned to 20, so they can't rebuild `submittedCount` or the fastest solve), and there is no pre-import backup (nothing on the device is replaced, so there is nothing to back up).
- **The file is untrusted.** It is checked in full (format, version, every field's type and length, duplicate keys, a 50 MB cap) before anything is written, a newer version is refused, and the merge runs in one IndexedDB transaction, so a failure writes nothing. Imported code is stored as text and only runs when the learner presses Run.
