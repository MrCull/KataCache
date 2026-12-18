# Handover: refactor for maintainability

The owner asked for an architecture and duplication review, then a refactor that makes the code easier for agents to understand and change. **No behaviour changes**: each step keeps every test as it is and passes all checks.

## Findings

- The package split is sound and literal duplication is low (jscpd: about 15 small clones, mostly e2e specs and runner workers).
- Language knowledge was scattered as `language === '…'` checks across the runner frame, `useRun`, the editor and the workspace components.
- `SolveView.vue` (1,200 lines, about 30 refs) mixes loading, layout settings, the tutorial demo and run control. `ChallengesView`, `ResultsPanel` and `ProgressView` are large, mostly CSS.
- There was no architecture map, and the README described the project as it was on day one.

## Done

1. Runner frame: worker lifetimes in one `RUNTIMES` table; `STAGED_LANGUAGES` in contracts shared by the frame and `useRun`; `exceedsValueLimit` shared by the workers; the unreachable "language support is on its way" branch removed; `docs/architecture.md` added.

## Next

2. One table of per-language traits in the app (file extension, tab size, phone editor note, the `python`/`csharp` boolean props on `ResultsPanel`, `ProblemPane` and `CallTable`), so a language's behaviour is in one place.
3. Split `SolveView` into composables (`useWorkspaceLayout` for the saved splits and wrap setting, `useLessonDemo` for the tutorial run, the challenge loading) and a header component.
4. Split `ChallengesView` (row and card components), `ResultsPanel` and `ProgressView`.

Steps 2 to 4 touch the Solve header, the catalogue card, the Progress page and the results panel, which the "% passed label" work is changing: start them once that has merged.
