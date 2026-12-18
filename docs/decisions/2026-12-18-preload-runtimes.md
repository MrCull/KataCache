# 18 December 2026: load the language before Run tests

The owner asked for the language to load before the learner presses Run tests, to save time. Until now the runner loaded each engine on the first run: .NET and Roslyn for C#, Pyodide for Python, QuickJS for JavaScript and TypeScript, sql.js for SQL. This amends "serves Pyodide on first use" in `2026-12-18-python.md`. The C# worker still stays warm as `2026-12-13-warm-csharp-worker.md` describes, and JavaScript and SQL still get a fresh worker per run.

- **The solve page sends the runner a `warm` request** once the editor is up and the browser is idle (`warmUp` in `apps/web/src/workspace/useRun.ts`). The runner never answers it and ignores it during a run. It is skipped when the browser asks to save data.
- **C# loads .NET, the references and, for query labs, EF Core, then compiles the learner's current code once.** Roslyn's first compile is over a second slower than later ones, so the request carries the harness and code the first run will compile. The worker never runs that assembly; it adds one small assembly towards the 25-run limit.
- **Python boots Pyodide in the worker the runs will use. JavaScript and SQL start the next run's worker**, which loads its engine and waits.
- **A run that arrives mid-load joins it** and shows the load's progress, so pressing Run straight away is never slower than before. A load that fails drops the worker, and the next run starts a fresh one, as before.

Measured on a local production build, from pressing Run tests on Pair sum to results, pressing at once against after waiting: C# 4.5 s → 0.8 s, Python 1.9 s → 0.06 s, JavaScript 0.9 s → 0.1 s. A C# query lab goes from 5.0 s to 1.8 s; the rest is EF building its model on the first query. Over a real connection the cold numbers are larger, so the saving is too.

**Trade-off:** a visitor who opens a challenge and never runs it now downloads the engine anyway: about 15 MB compressed for C# (17 MB for a query lab) and 5.5 MB for Python. That comes out of the hosting plan's monthly transfer, and the browser caches it for later visits. It also competes with C# IntelliSense loading its own copy of .NET, which is why it waits for the editor and an idle moment. Nothing on the page moves, so layout shift is unchanged.
