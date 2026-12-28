<h1 align="center">
  <img src="apps/web/public/favicon.svg" width="56" height="56" alt=""><br>
  KataCache
</h1>

<p align="center">
  <strong>Free, open-source coding practice in your browser.</strong><br>
  JavaScript, TypeScript, Python, SQL, C# and Java, plus EF Core query labs.<br>
  No account, no paywall, no install. Your code runs on your device.
</p>

<p align="center">
  <a href="https://kata-cache.com"><strong>kata-cache.com</strong></a>
  ·
  <a href="https://kata-cache.com/about">About</a>
  ·
  <a href="docs/architecture.md">Architecture</a>
  ·
  <a href="docs/authoring.md">Add a challenge</a>
</p>

<p align="center">
  <img src="docs/screenshots/challenges.webp" alt="The KataCache catalogue: pick a language, then a challenge, grouped by level from Tutorial to Boss" width="900">
</p>

## Why

I like practising with coding katas, but I kept hitting the same two walls: a paywall in front of the good bits, or the language I wanted to practise in wasn't supported. So KataCache is a completely free and open-source version, in the languages people actually use at work.

## What you get

- **72 challenges** across three tracks: 45 algorithm challenges, 16 on JavaScript and TypeScript themselves (closures, promises, timers and types), and 11 query labs, laid out as a ladder from Tutorial and Basics through Easy, Medium and Hard to Boss.
- **Six languages.** Every algorithm challenge works in JavaScript, TypeScript, Python, C# and Java. Query labs run SQL or C# with EF Core (most offer both) against a real SQLite database.
- **A proper editor.** Monaco (the editor in VS Code), with Roslyn-powered completions and errors for C#, TypeScript checking, and a simpler editor on phones.
- **Hidden tests, hints and worked solutions.** Run the tests, see each case pass or fail beside your code, take a hint if you're stuck, and compare your answer with the reference once you're done.
- **Progress that stays yours.** Drafts, solves and your streak are saved in your browser. Export a backup and import it on another device.
- **Light and dark themes**, keyboard shortcuts (Ctrl+K to search, Ctrl+Enter to run) and a layout that works on a phone.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/solve-javascript.webp" alt="Pair sum solved in JavaScript: the problem on the left, the code and a 10/10 passed result on the right"></td>
    <td width="50%"><img src="docs/screenshots/solve-csharp.webp" alt="LRU cache solved in C#, compiled and run in the browser"></td>
  </tr>
  <tr>
    <td align="center"><b>Solve in JavaScript</b>: problem, editor and results side by side</td>
    <td align="center"><b>Or in C#</b>: real .NET, compiled in your browser</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/query-lab.webp" alt="A SQL query lab with the database's tables and relationships drawn in the Data tab"></td>
    <td><img src="docs/screenshots/solved.webp" alt="The Challenge solved dialog, offering the next challenge or a jump to the next level"></td>
  </tr>
  <tr>
    <td align="center"><b>Query labs</b>: SQL or EF Core against a real schema</td>
    <td align="center"><b>Solved</b>: on to the next one, or skip a level</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/progress.webp" alt="The progress page with solved challenges, streak and backup and restore"></td>
    <td><img src="docs/screenshots/challenges-dark.webp" alt="The catalogue in the dark theme, filtered to SQL"></td>
  </tr>
  <tr>
    <td align="center"><b>Progress</b>: kept on your device, with backups</td>
    <td align="center"><b>Dark theme</b></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/phone.webp" alt="Pair sum on a phone, with Problem and Code tabs" width="260">
  &nbsp;&nbsp;
  <img src="docs/screenshots/about.webp" alt="The About page" width="560">
</p>

## How it works

There is no server running your code. Both halves of KataCache are static sites, and everything happens in the learner's browser.

```mermaid
flowchart LR
  subgraph app["kata-cache.com (the app)"]
    direction TB
    UI["Catalogue, editor, judge<br/>(Vue 3 + Monaco)"]
    DB[("IndexedDB<br/>drafts, progress, backups")]
    UI --- DB
  end
  subgraph runner["run.kata-cache.com (the runner)"]
    direction TB
    Frame["Runner frame<br/>watchdogs, validation"]
    W1["JS / TS<br/>QuickJS"]
    W2["Python<br/>Pyodide"]
    W3["C# and EF Core<br/>.NET + Roslyn (WebAssembly)"]
    W4["Java<br/>javac + TeaVM (WebAssembly)"]
    W5["SQL<br/>sql.js (SQLite)"]
    Frame --> W1 & W2 & W3 & W4 & W5
  end
  UI -- "hidden iframe + MessageChannel<br/>versioned, validated protocol" --> Frame
  Frame -- "what each case returned" --> UI
```

- **Two origins, on purpose.** The runner lives on its own subdomain, so the browser itself stops learner code reading the app's saved data ([why](docs/decisions/2026-12-15-runner-subdomain-and-analytics.md)).
- **One worker per language**, each started on demand, watched by a timeout, and thrown away if it misbehaves.
- **Grading happens only in the app.** The runner reports what each test case returned; the app's judge decides pass or fail. Every message across the boundary is checked by the parsers in `packages/contracts`, on both sides.
- **Challenges are content, not code.** Each one is a folder in [`challenges/`](challenges/) with its problem, test cases, hints, explanation and a reference solution per language. CI runs every reference solution against every test.

### Repository layout

| Path | What lives there |
|---|---|
| [`apps/web`](apps/web) | The Vue app: catalogue, workspace, progress |
| [`apps/runner`](apps/runner) | The sandboxed runner page and its per-language workers |
| [`packages/contracts`](packages/contracts) | Every message between app, runner and workers, with a parser for each |
| [`packages/judge`](packages/judge) | Challenge schema, grading, starters and per-language test harnesses |
| [`packages/js-exec`](packages/js-exec), [`packages/sql-exec`](packages/sql-exec) | Running one JavaScript or SQL test case in isolation |
| [`packages/content`](packages/content) | Loads and checks `challenges/`, builds the content packs |
| [`src/dotnet`](src/dotnet) | The C# runner and C# editor analysis, compiled to WebAssembly |
| [`challenges`](challenges) | The challenges themselves |
| [`e2e`](e2e) | Playwright tests against the production build |
| [`docs`](docs) | Architecture, authoring guide, decisions |

[docs/architecture.md](docs/architecture.md) maps every package and follows one run from Run tests to the saved result.

## Develop

Needs Node 26 (see `.nvmrc`). C# also needs the .NET 11 SDK with the `wasm-tools` workload; without it the runner builds without C#.

```sh
npm ci
npm run build:dotnet   # optional: the C# runner and editor analysis
npm run dev            # app on http://localhost:5173, runner on http://127.0.0.1:5174
```

## Test

```sh
npm run lint
npm run typecheck
npm test                       # unit and component tests (Vitest)
npm run challenge:check        # every reference solution against every test
npm run challenge:check:csharp
npm run build
npx playwright install
npm run e2e                    # serves the build with the real deployed headers
```

[AGENTS.md](AGENTS.md) lists every check and the gotchas.

## Deploy

CI (`.github/workflows/ci.yml`) tests every PR, then deploys the runner followed by the app to Azure Static Web Apps. Owner PRs get a preview pair; fork PRs get CI only.

| Name | Kind | Value |
|---|---|---|
| `AZURE_SWA_TOKEN_RUNNER` | secret | Deployment token of the `katacache-runner` Static Web App |
| `AZURE_SWA_TOKEN_APP` | secret | Deployment token of the `katacache-app` Static Web App |
| `APP_ORIGINS` | variable (optional) | Origins allowed to frame the production runner. Default `https://kata-cache.com` |

## Contributing

Found a wrong test, a confusing problem or a bug? Use **Report a problem** on any challenge, or open an issue. To add a challenge, start with [docs/authoring.md](docs/authoring.md). [docs/decisions/](docs/decisions/) records what's been agreed and why, and wins over the original [brief](docs/brief/README.md).

## Licence

[MIT](LICENSE), for the code and the original challenge content. The open-source software KataCache ships is listed, with its licences, at [kata-cache.com/licences](https://kata-cache.com/licences).
