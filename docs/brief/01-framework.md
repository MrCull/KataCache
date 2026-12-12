# Framework choice

> Proposed approach. Preserve the [core outcomes](OUTCOMES.md) and improve the details where evidence supports a change.

Both candidates can ship on static hosting. Blazor here means standalone WebAssembly. Blazor Server requires a live connection and fails the offline requirement.

| Decision | Vue 3 + TypeScript | Standalone Blazor WebAssembly |
|---|---|---|
| Catalogue and JS-only visits | Lazy-load Monaco and each runtime separately. No .NET needed. | .NET boots for the UI. Can defer Roslyn and other assemblies. |
| Editor and browser APIs | Direct access to Monaco models, providers, workers, IndexedDB and service workers. | JS interop or wrappers for the same APIs. Batch frequent editor events on the JS side. |
| C# engineering | Separate .NET projects and a typed message protocol. Two toolchains. | Familiar C# components and shared DTOs. Still need isolated execution and JS editor integration. |
| Runtime footprint | Can keep .NET out of the UI and discard execution workers. | UI runtime remains resident alongside isolated workers. Measure actual memory. |
| Contributor experience | JS developers can work on the UI without the SDK. | Strong fit for a predominantly .NET team. |
| Long-term trade-off | More boundary testing and packaging work. | Fewer UI languages, more editor integration work. |

**Vue is the recommended starting point.** The editor is the busiest integration and half the supported programming modes are JS-based. Keep compilation, completion and EF in C# libraries. Blazor would be reasonable if the site became C#-only. Changing UI frameworks would not solve an EF provider or sandbox issue.

Use Vue Router, Vite, strict TypeScript, Pinia for transient UI state and Dexie over IndexedDB. Use a pinned .NET 10 LTS / C# 14 baseline with matching EF Core 10 packages for the first spike. Lock dependencies, language versions and reference assemblies, publish the tested versions in the UI. Use Vitest, .NET unit tests and Playwright. Run the same production build in CI and on static hosting.

## Boundaries to keep stable

| Module | Owns | Never depends on |
|---|---|---|
| web/catalogue | Search, collections, language availability | Compiler, editor, individual fixtures |
| web/workspace | Navigation, draft lifecycle, active revision | EF or Roslyn assemblies |
| analysis | Immutable project snapshots, semantic edits | Running learner code |
| runner host | Handshake, load, execute, stop | Main origin database |
| judge | Pure normalisation, evidence checks, score | DOM, persistence, wall-clock rankings |
| content builder | Schema validation, reference checks, manifest publication | Production credentials |

Prefer a generated versioned wire format to sharing live objects between Vue and C#. Keep C# analysis and execution separate publish targets so a timeout cannot destroy the completion session. Pin the same core library references in both. Avoid shipping the C# Features assemblies to JS-only users.

**Revisit the decision** if the spike proves Blazor can reuse a maintained editor integration that materially cuts implementation work. Compare like for like. Both builds must isolate execution, provide identical completion and pass the same cancellation case. Measure cold catalogue bytes, JS-only bytes, peak memory with both C# workers and time to first completion. A faster compiler microbenchmark alone says little about the UI framework.
