# Coding agent brief

Use this pack as a starting point for a free, local coding practice site. Follow the owner's latest instructions and the target repository's conventions. Where guides disagree, use the core outcomes here and document important assumptions. Review the existing code before proposing a rewrite.

## Name and design

**The owner will tell you the name when they have chosen it.** Leave naming to them. Continue engineering work in the meantime. If a visible title is needed, use “Coding practice” as a temporary label in one configuration entry. Use stable, brand-neutral package names, storage keys, routes and test data. A future display-name change must preserve saved work.

Everything in `inspiration-only/` is optional. Feel free to skip it entirely. Create a fresh design around the learner's tasks. Do not copy the prototype into the app, import its branding or artwork, reproduce its layout, or use its screenshots as visual regression targets. Keep the folder out of production assets. Do not infer a repository name, deployment URL or domain from the examples.

## Core outcomes to preserve

- Anyone can browse, edit, run and review challenges for free without an account, installation or mandatory backend. Source and progress stay on the learner's device. Handle missing runtimes and offline access explicitly.
- Support C#, JavaScript and TypeScript. Provide real context-sensitive desktop member completion after a dot, narrowing as the learner types, plus diagnostics mapped to editable source.
- Provide a broad, built-in collection of standard interview problems. Enable discovery by language, difficulty, name, short description and progress. The 150-problem syllabus is a proposed coverage plan.
- Run examples and full tests locally. Show useful feedback, including the failing input and expected versus actual output. Keep drafts, attempts, scores and completion per language. Support cancellation and recovery without freezing the UI.
- Let contributors add challenges through a reviewed PR. Validate content in CI and discover it automatically on the next release without editing application routes.
- Treat EF Core query practice as a high priority. Prove relational translation and execution early. If blocked, document the exact limitation. Keep ordinary LINQ exercises distinctly labelled.

## Use independent judgement

Vue, Blazor, Monaco, runtime packages, storage libraries, exact schemas, scoring rules, thresholds and milestones are design proposals. Reuse effective parts. Improve or replace them when the alternative better serves the core outcomes. Record substantial decisions with the trade-off, evidence and test that will catch regressions. Avoid spending the first sprint on branding or a full design system.

## First implementation assignment

Unless the owner gives a different task, start with [the overview](00-overview.md), [the feasibility plan](02-proof-of-concept.md) and [the runtime guide](04-runtime.md). Use the remaining guides as needed.

1. Inspect the target repository, SDKs, tests and CI. Distinguish the supplied example checkers from actual application tooling. The proposed npm scripts do not exist in this pack.
2. Build the smallest complete journey using [Pair sum](../../challenges/algorithms/pair-sum/problem.md). Discover the folder, open the challenge, edit source, run examples, submit, see a failure, correct it and retain the result after refresh. Start with C# to expose the biggest technical risk. Exercise the same fixtures in JS and strict TS.
3. Verify semantic suggestions and cancellation in a real published browser build. Demonstrate that a stopped loop leaves the draft intact and a subsequent correct run succeeds. Protect app storage and block unauthorised network access from submitted code.
4. Run the [EF feasibility test](05-query-labs.md) before expanding the catalogue. Verify actual SQL execution against independent data. Direct SQLite results alone cannot prove the EF integration.
5. Add a second challenge through the proposed author workflow. Confirm discovery after building and rejection of broken content. Expand only after validating the path end to end.

## What to report

Provide changed paths, exact reproducible PowerShell commands, tests run and their results, supported browsers, material departures and unresolved issues. Distinguish working functionality from simulated states. Never count a catalogue title as a playable challenge. Report which language variants actually passed. A working slice is a progress milestone, not the complete site.
