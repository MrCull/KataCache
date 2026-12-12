# First milestone and decision gates

> Proposed approach. Preserve the [core outcomes](OUTCOMES.md) and improve the details where evidence supports a change.

Build a production-mode vertical slice with three problems. Run it on current desktop Chromium, Firefox and Safari. Record browser, hardware, build hash, cold transfer, warm start, memory where measurable, completion latency and grading time. Report failed combinations.

| Slice | Required demonstration |
|---|---|
| Pair sum | Solve the same inputs in C#, JS and TS. Each offers meaningful member completion. A wrong result shows a diff. A TS type error blocks grading. |
| Longest distinct substring | Run an infinite loop, press Stop and immediately run a correct answer. No frozen editor, lost draft or stale result. Reload offline and reopen the saved solution. |
| Customer spend | Compile a learner's EF expression against a provided model. Get member suggestions, translate to SQL, run over two fresh databases and show executed SQL. Reject a deliberately untranslatable filter. |

Use a real published build with trimming settings, CSP and cross-origin hosting enabled. Test on a mid-range 8 GB laptop as well as a development machine. First investigate .NET packaging, the SQLite native dependency, dynamic assembly loading, reference preservation, browser memory and worker startup. Try preserving required assemblies explicitly or disabling trimming for the runner if needed. Do not enable a configuration that prevents dynamic compilation.

If completion is slow, retain the analysis worker and reuse project metadata. If memory is too high, unload inactive workers first. If relational EF fails, ship clearly labelled LINQ-to-Objects exercises as a separate feature, keep EF in the backlog and document the failed gate. Never label an in-memory collection or EF InMemory exercise as a verified SQL query. Failure of C# execution or semantic completion blocks v1.

## First PR sequence

1. **Static shell.** Serve app and runner from two distinct HTTPS origins, with production headers. Add a test ping using a versioned MessageChannel. Reject an unexpected sender and a mismatched protocol. Check direct navigation and browser refresh.
2. **Pair sum.** Load the included folder, display both examples, run the ten cases through all adapters. Copy the reverse-scan solution, then substitute the forward early-return version pictured in the failed test. Expect 100 and 90 respectively. Record cold and warm timings.
3. **Semantic editing.** Exercise a broken intermediate line, a corrected line and an edit while an old response is pending. Demonstrate that the editor keeps working after stopping a loop. Check Ctrl+Space and accept a LINQ extension method.
4. **EF.** Start from the included four fixtures. Compare a real SQLite command log with the baseline results. Test a helper method inside Where and a different helper inside the final projection. Save the generated SQL and explain the difference.
5. **Offline.** Disconnect after a verified installation, close every tab and start from the saved challenge URL. Simulate an interrupted pack upgrade. The last verified pack must still run.

### Evidence template

| Field | Required value |
|---|---|
| Environment | Date, commit, OS, RAM, browser and version, network profile, runtime hashes |
| Cold | Compressed bytes by asset group, first useful catalogue, first diagnostics, first result |
| Warm | Sample count, median and p95 for completion, example run and full grade |
| Recovery | Stop latency, post-stop run result, stale response count, edited source preserved |
| EF | Exact provider/build, dataset IDs, command counts, translation evidence |
| Decision | Pass, conditional or blocked, issue link and a specific retest |

Compare a fresh browser profile against a cache-warm cold tab and an already loaded editor. A first load in a tab with an active compiler is an invalid cold measurement.
