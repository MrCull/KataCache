# Editor and execution

> Proposed approach. Preserve the [core outcomes](OUTCOMES.md) and improve the details where evidence supports a change.

### Semantic completion is mandatory

Use Monaco ESM with self-hosted worker assets and separate model URIs per challenge, revision and language. Load it only on workspace entry. Provide line numbers, indentation, matching brackets, undo, find, hover types, signature help, inline errors and a manual completion shortcut. Disable suggestions from unrelated open files.

| Mode | Implementation and acceptance example |
|---|---|
| C# | Roslyn workspace and CompletionService in a long-lived .NET analysis worker. With `using System.Linq;`, `numbers.` on `int[]` offers Length, Where and Select. Typing `.Wh` narrows to Where. Show overloads and apply the correct text edit. |
| EF Core | Analyse with the actual supplied model, DTOs and EF references. `db.Customers.` offers query operators. Inside `Where(c => c.)` show Name and Orders. |
| JavaScript | Monaco JS language service with inference and generated JSDoc for inputs. `items.ma` on an array offers map. No spurious Node or DOM globals. |
| TypeScript | Monaco TS language service and pinned compiler with strict checking. Infer callback parameters and filter members by prefix. A string assigned to a number produces a mapped diagnostic. |

On dot or Ctrl+Space, request completions at the current UTF-16 offset. Return insert/replace span, display label, kind, sort key and lazy documentation. Let Monaco filter the active list as the user types. Support Enter/Tab to accept and Escape to dismiss. Handle incomplete code. Debounce diagnostics by about 200 ms. Cancel obsolete requests and discard mismatched model versions. Test CRLF, Unicode and generated wrapper line offsets.

Keep analysis separate from execution. Never execute code to infer types. Use identical imports, language settings and allowed references in both paths. Warm analysis on language selection and show progress rather than a dead editor.

### Runner design

1. The SPA reads a validated challenge pack and takes a snapshot of the editor model. It sends a typed request to a dedicated runner origin. Keep expected answers and grading in the parent.
2. An isolated frame starts a disposable execution worker per run. Compile once for the selected suite, then instantiate fresh inputs and a new solution object per case. Keep one worker per suite for speed. Reset the runtime between submissions. Document that static/global state can persist within a suite. Use separate workers for cases requiring strict isolation.
3. **C#** uses Roslyn to compile a fixed harness and learner source in memory, invoke a typed entry point and await supported Tasks. No arbitrary NuGet restore, analyzers, generators, unsafe compiler mode or project files. Map learner diagnostics back to their document. Use .NET's browser-compatible interpreter configuration.
4. **JS / TS** use a fresh QuickJS WASM context per case with only declared helpers and bounded console output. Type-check TS before emitting JS. Keep accepted ECMAScript features and type definitions aligned with the engine. Pump pending jobs within the deadline for Promise exercises.
5. The parent receives structured results, compares values and writes a submission transaction. Ignore late replies after cancellation or edits. Never render returned strings as HTML.

Request fields include protocolVersion, runId, challengeId, revision, modelVersion, mode, language, source, runtimeVersion, inputs and limits. Responses include ready, diagnostics, caseStarted, caseResult, output, complete, cancelled or failed. Validate sizes and shapes on both sides. Treat all child messages as untrusted. Users can inspect or alter local tests and scores. This is for practice, never certification.

### Safety and limits

- Host the runner on a separate origin with no secrets, accounts or application storage. Allow only the app as frame parent. Restrict frame permissions, validate exact origin/source at handshake and transfer a dedicated MessageChannel. Apply restrictive CSP to the worker response itself. Restrict runtime loads to pinned assets. Block unnecessary connections and test that submitted code cannot read app data or send external requests. A worker alone provides no such guarantee.
- Do not execute imported drafts, query strings or shared code automatically. Sanitise Markdown, disallow raw HTML, remote embeds and arbitrary executable challenge metadata. Keep third-party scripts out of execution contexts.
- Initial configurable limits per suite are 30 seconds for cold loading, 15 seconds for compilation and 5 seconds for execution, with a separate 15-second EF execution limit. Enforce the execution deadline from outside the worker. Bound output to 64 KiB, source to 128 KiB and result payloads to 1 MiB per case. Set a QuickJS heap limit and interrupt handler. Test memory exhaustion separately. Browser .NET has no assumed hard per-submission memory cap.
- Stop terminates the worker, drops pending output and restores controls. Distinguish cancellation, download failure, infrastructure failure and learner failure. Only learner submissions count towards scores. Never send source, inputs or results to telemetry.

## Completion pipeline

1. Build a project per reference-set hash. Supply the same model assembly, imports, nullable context, language version and harness class as execution. Use a stable virtual file path. Create a Roslyn AdhocWorkspace with the C# language features loaded. A missing CompletionService is an installation error.
2. Apply edits to the analysis document. Convert Monaco positions using model.getOffsetAt and account for any wrapper prefix. Keep one newline convention across the bridge. Use a Roslyn document snapshot for GetCompletionsAsync. Retain completion identities only for that snapshot.
3. Resolve documentation lazily for the highlighted item. On acceptance obtain the actual change from the service, including any required additional edits. Translate offsets back with getPositionAt. Reject edits outside the user file. If a model changed, ask again.
4. Include regression cases for generics, overloaded methods, nullable chains, partially typed member names, extension methods, a surrogate pair in an earlier comment and switching tabs mid-request.
5. Use Monaco TS defaults and extra declarations matching the challenge. Isolate virtual projects to avoid stray declarations. Complete JS with JSDoc. Require TS diagnostics before emission. Disable arbitrary module imports. The example adapters strip the export declaration when wrapping the entry point for a script-only engine.

## Execution state machine

Idle → loading → compiling → running → comparing → complete. Stop, timeouts and errors have distinct terminal states. A repeated submit while active is disabled. Initialise a new run ID on retry. Keep the previous submission immutable.

Example initial payload after a successful handshake, omitting transport-only fields.

```json
{
  "protocolVersion": 1,
  "type": "execute",
  "runId": "r17",
  "modelVersion": 8,
  "challengeId": "pair-sum",
  "revision": 1,
  "mode": "examples",
  "language": "javascript",
  "runtimeVersion": "js-pack-1",
  "source": "function pairSum(numbers, target) { return [] }",
  "inputs": [{"caseId":"single","args":[[5],10]}],
  "limits": {"executionMs":5000,"outputBytes":65536}
}
```

The example shows one selected case. Echo protocol, run and model version on events. Each case may emit exactly one terminal result. Unknown, duplicated or missing results invalidate the run as a protocol failure. Apply a total transfer ceiling as well as per-message bounds. Never accept a score from the runner.

Start timers in the trusted parent. The frame owns the worker and terminates it on Stop. If the frame fails to acknowledge, destroy it and recreate on the next run. Record only an anonymous failure category locally. A same-origin analysis worker must never load submitted assemblies or arbitrary source generators.

## Deployment checks

Give app and runner distinct origins, self-host dependencies, set precise frame-ancestors and frame-src policies and avoid wildcard postMessage targets. Avoid document.domain and shared domain cookies. Test worker headers separately. Restrict all browser bridges, including .NET JS interop, to the minimum the host can support. Verify allowed asset fetches cannot become an unrestricted request channel. Do not promise complete protection from malicious submissions. If confinement fails, withhold public execution until reviewed. A restrictive CSP or an allowlist of C# references alone is insufficient.
