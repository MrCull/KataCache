# Handover: refactor for maintainability

The owner asked for an architecture and duplication review, then a refactor that makes the code easier for agents to understand and change. **No behaviour changes**: each step keeps every test as it is and passes all checks.

## Findings

- The package split is sound and literal duplication is low (jscpd: about 15 small clones, mostly e2e specs and runner workers).
- Language knowledge was scattered as `language === '…'` checks across the runner frame, `useRun`, the editor and the workspace components.
- `SolveView.vue` (1,200 lines, about 30 refs) mixes loading, layout settings, the tutorial demo and run control. `ChallengesView`, `ResultsPanel` and `ProgressView` are large, mostly CSS.
- There was no architecture map, and the README described the project as it was on day one.

## Done

1. Runner frame: worker lifetimes in one `RUNTIMES` table; `STAGED_LANGUAGES` in contracts shared by the frame and `useRun`; `exceedsValueLimit` shared by the workers; the unreachable "language support is on its way" branch removed; `docs/architecture.md` added.

2. App languages: `LANGUAGE_TRAITS` (extension, indent, phone editor note) and `nameIn`/`callIn`/`constructorIn` in `content/languages.ts`; `ResultsPanel` and `CallTable` take a `language` prop instead of `python` and `csharp` booleans.
3. `SolveView`: the title row is `SolveHeader.vue`; saved layout settings are `useLayout`; the run timer is `useElapsed`. Checked with pixel-identical before/after screenshots of six pages at three sizes. The challenge loading (`open`) and the tutorial demo stay in the view: they share too much state with it to move cleanly.

## Next

4. Split `ChallengesView` (row and card components), `ResultsPanel` and `ProgressView`.

