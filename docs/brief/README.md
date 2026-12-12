> **Archived brief (spec pack v3, 12 Dec 2026).** The product owner's original specification. Where `docs/decisions.md` differs, the decision wins. The `inspiration-only/` mock-ups and `tools/` scripts stay in the original ZIP.

# Browser coding practice | Project brief

Revision 3 · 12 December 2026 · Name pending

**Coding agent? Read [AGENTS.md](OUTCOMES.md) first.** This pack is a starting point. The owner will provide the name. Develop an original interface and use your judgement to improve the technical proposals.

## Suggested handover message

> Read AGENTS.md and the relevant guides. Treat the pack as a base specification. I’ll provide the name separately. Design your own interface and ignore the suggested brands. Review the proposed approach against the actual repository, then implement and test the first working slice. Explain material changes, evidence and remaining risks.

## Read by task

| Task | Guide |
|---|---|
| Choose Vue or Blazor | [Framework and boundaries](01-framework.md) |
| Start the first development sprint | [Feasibility tests and PR order](02-proof-of-concept.md) |
| Design the learner journey | [Interface and accessibility](03-interface.md) |
| Build IntelliSense and local execution | [Analysis, protocol and safety](04-runtime.md) |
| Grade real database queries | [EF Core labs](05-query-labs.md) |
| Add an exercise by PR | [Content and review](06-contributing.md) |
| Preserve attempts and scores | [Progress and offline data](07-progress.md) |
| Plan CI and releases | [Delivery and release gates](08-delivery.md) |
| Review scope | [162-item syllabus](09-syllabus.md) and [machine-readable planning list](catalogue.json) |
| Consider later features | [Optional roadmap](10-future-ideas.md) |
| Review dependencies | [Research, reuse and licences](11-sources.md) |

## Check the two worked examples

From the extracted folder in PowerShell with Node 24 and Python 3 installed, run the following. Neither command installs dependencies. The JavaScript check executes the included example source. Only run it on trusted files.

```powershell
node .\tools\check.mjs
python .\tools\check_sql.py
```

The first checks [Pair sum](../../challenges/algorithms/pair-sum/problem.md) in JS and stripped TS against ten fixtures and 35,154 generated comparisons per language. The second compares an independent SQLite query against four [customer datasets](examples/highest-spending-customers/datasets.json). Both passed during preparation. TypeScript also passed a separate strict type check. C# files are method snippets for a generated harness and have not been compiled here. No browser execution engine or EF provider is included.

The planning catalogue defines IDs and target languages. Only the two example folders contain detailed tasks. The remaining 160 need authoring and all 162 need production browser verification. The npm commands in the contributor guide specify future tooling.

## Optional inspiration only

The old name ideas (in the original brief ZIP only) and mock-ups (in the original brief ZIP only) are archived separately. They carry no design or naming requirements. Extract the ZIP before opening the HTML walkthrough. No server is required.

- Search the six sample rows or filter by difficulty and language. Open **Pair sum** for an unsuccessful attempt, then **View progress**.
- Click **Resume challenge** to see C# completion. Click **Submit all** for a simulated successful query and SQL. Edit query returns to the completion example.
- These are linked design states with sample data. The code display, editor controls, scores, completions, execution and SQL are illustrative. Only the sample catalogue filters and navigation are interactive. The full app has yet to be built.
- Screenshots include catalogue (in the original brief ZIP only), mobile (in the original brief ZIP only), IntelliSense (in the original brief ZIP only), SQL (in the original brief ZIP only), failed case (in the original brief ZIP only) and progress (in the original brief ZIP only).

