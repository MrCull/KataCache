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
- **The default language is JavaScript** until C# is runnable. The brief's default of C# applies once C# works. *(C# became the default on 13 December 2026.)*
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

## 13 December 2026: C# usings and packages

- **Learners write their own `using` lines, and nothing is imported implicitly.** The C# starter opens with a visible `using System;`. Usings at the top of the learner's code are kept outside the Solution class when it compiles (`packages/judge/src/usings.ts`), so learner lines keep their numbers. Before this, `System`, `Collections.Generic`, `Linq` and `Text` were added out of sight and a learner's own `using` failed to compile. The owner chose visible over implicit so the code reads like a normal C# file.
- **Adding a using is one click:** an "Add using" menu above the editor (desktop and phone) lists common .NET namespaces, Ctrl+. on a known type or LINQ method offers its using, and a "not found" compile error has an "Add using" button. The mapping from names to namespaces is a fixed table, not Roslyn, until semantic completion lands.
- **No NuGet or third-party packages, and no JS/TS imports.** The full .NET base library is already referenced, which covers LINQ, `PriorityQueue`, immutable collections, `Regex` and `BigInteger`. The owner ruled out MoreLINQ and System.Interactive: they add download size and make some katas one-liners.
- **A challenge can ban namespaces** with `bannedNamespaces` in `challenge.json`, for example `System.Linq` for "implement it yourself". The ban shows as a Rules line under the title, greys the namespace out in the menu, and a run that uses it fails with a plain message before compiling. It's a text check, a guard against mistakes rather than a sandbox.
- **Reference solutions write their own usings**, like a learner. CI compiles each one in its own file with implicit usings off.
- **Saved drafts:** IndexedDB schema 2 writes the four usings that old C# drafts relied on at their top, once, so they keep compiling. Past attempts are left as they were.
