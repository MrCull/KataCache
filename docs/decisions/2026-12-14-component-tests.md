# 14 December 2026: component tests, and how the theme is stored

## Component tests

- **New UI behaviour is tested with component tests**, chosen by the owner for the Flex 2 build ([issue 52](https://github.com/MrCull/KataCache/issues/52)). These use Vitest with Vue Test Utils in happy-dom. They run in tens of milliseconds, against hundreds of milliseconds to seconds for each Playwright test.
- **The seams:**
  - Pure rules, such as streak days and tags, get plain unit tests.
  - Views and components get component tests. A component test mounts the real component and its children and stubs only what a simulated DOM can't run (Monaco, the runner, workers).
  - Playwright keeps a few end-to-end journeys for what needs a real browser: Monaco, the runner, IndexedDB, the CSP and real layout.
- **UI-only e2e tests have moved to component and unit tests**, chosen by the owner: the catalogue, the solved panel, Report a problem, the query lab's data view, unsupported languages, not-found, the build stamp, phone Add using, the banned-namespace menu, the function style toggle, progress export and import, and the old C# drafts upgrade.
- **Playwright keeps** the runner boundary, CSP and hosting; runner execution; all C# and EF Core runtime; references; Monaco; layout (the editor stays put, the phone layout); and the fail, fix, submit and refresh journey. One test (`e2e/pages.spec.ts`) visits every page in each browser with the console and CSP trap on, so a page that only breaks in a real browser still fails.
- **How to write one:** a component test is a `*.test.ts` next to the component, starting with `// @vitest-environment happy-dom`. Query by role and accessible name, as the e2e suite does.

## Theme storage

- **The theme choice is kept in `localStorage` (`kc-theme`), not IndexedDB** like other settings. It has to be read synchronously before the first paint, or the page would flash the wrong theme. The value is only a display preference, so it is left out of progress backups.
- **`data-theme` is always set** (`light` or `dark`), resolved from the system until the learner picks one, so the CSS has one dark rule instead of a media query plus an override.
