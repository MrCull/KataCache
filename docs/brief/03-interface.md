# What the learner sees

> Proposed approach. Preserve the [core outcomes](OUTCOMES.md) and improve the details where evidence supports a change.

### Library

- Land on `/challenges` with a prominent search box, resume card, overall count and a compact filter bar. No account prompt, marketing splash or compulsory tour.
- Show a searchable table on desktop and cards on a phone. Each item has status, title, one-sentence task, difficulty in words, supported languages, topic and best score. Example **Pair sum** · Find the positions of two entries that add to the target · Easy · C# / JS / TS.
- Search title, aliases, tags and short description case-insensitively. Rank exact title, prefix, then other matches. Include common aliases such as “two sum”, “BFS” and “binary search”. Show match count, clear filters and a useful empty state.
- Filter by language, track, Easy / Medium / Hard, topic, unsolved / attempted / solved, favourites and review due. Combine different filters with AND and selected values within one filter with OR. Sort by recommended order, difficulty, name, best score or last attempt. Random respects active filters.
- Keep filters, search and sort in the URL, e.g. `/challenges?lang=csharp&difficulty=easy&q=pair`. Back restores scroll, focus and filters. First visit defaults to C# with all difficulties. Remember the last language. Show both unique solved and per-language progress.
- Offer a guided first ten, topic collections and a daily challenge selected deterministically from the installed catalogue and UTC date. Exclude unsupported variants. No streak penalties.

### Workspace

Route `/solve/:id/:language`. Use `csharp`, `javascript` or `typescript`. EF is a C# track with its own references. Show an alternative language picker if a deep link is unsupported.

| Area | Behaviour |
|---|---|
| Header | Back to results, title, difficulty, language, saved state, runtime readiness and next matching challenge. |
| Left pane, initially 40% | Problem, examples, constraints, complexity goal, hints and explanation. EF adds schema, relationships and seed rows. |
| Right pane | Editor, reset with confirmation, format, font size, theme, full-screen, Run examples, Submit all, Stop. Keep actions visible while scrolling. |
| Resizable lower panel | Tests, output, diagnostics, SQL where relevant, and attempts. Auto-focus the first failure without stealing keyboard focus from the editor. |
| After success | Passed count, score, personal best, complexity discussion, compare previous solution, solve in another language or continue. |

Persist splits and theme. Switch languages without changing other drafts. Never silently reset an attempt. Support Ctrl/Cmd+Enter to run and Ctrl/Cmd+Shift+Enter to submit. Provide visible controls and an accessible escape from editor tab capture. Use light, dark and high-contrast themes, keyboard navigation, labelled controls, live status announcements and text alongside status colours. Target WCAG 2.2 AA.

On narrow screens switch between Problem, Code and Results. Monaco does not officially support mobile browsers. Supply a basic accessible textarea fallback with Run, Submit and drafts, and describe any mobile limitations before opening the editor. Full completion is a desktop release requirement.

## Screen states and copy

| Situation | Message and next action |
|---|---|
| C# selected for the first time | Show measured download size, progress, retry and a way to keep reading. Keep the editor usable while loading. |
| User edits a graded solution | Mark “Results for an earlier edit”. Retain the old result with the matching source snapshot. |
| Test suite stops halfway | Show completed, failed and unrun separately. A manual stop has no score. |
| Offline language missing | “C# hasn't been downloaded on this device.” Offer an installed language or pack settings without losing the C# draft. |
| Storage denied | Keep an in-memory draft, show a persistent warning and offer a source download. |
| No challenges match | Show active filters and one-click reset. Do not silently broaden the results. |

## Design freedom and accessibility

Design the interface independently. The archived screens illustrate situations such as a failing test and an EF query. Their layout, aesthetic, copy and interactions are optional. Evaluate alternatives against the tasks below.

- A returning learner can resume the right draft without searching for it.
- A first-time visitor can find an easy challenge in their preferred language without knowing its title.
- A learner can move from a failed case to the relevant code without losing the input or their place.
- At 200% zoom keep Run, Stop and the active diagnosis reachable. All resizing controls need a keyboard alternative. Preserve layout preferences where feasible.

Avoid relying on colour. Expose counts in a polite live region once per run. Keep focus on the triggering button unless the user opens an error. A diagnostic link restores the right model, selects the relevant range and announces the location.
