# 15 December 2026: more Google Analytics events, and GA on by default in production

- **GA is on in production with the owner's measurement id, `G-QJ7TN8P0P9`**, written into `deploy.yml`. (It replaced `G-213G0FSCF6` on 2026-12-16, a property created in the wrong account.) The id is public (every page carries it), so it needn't be a secret; the repo variable `GA_MEASUREMENT_ID` still overrides it. Previews, e2e and development still build without GA.
- **More events, asked for by the owner, on top of [Google Analytics](2026-12-15-google-analytics.md).** Each carries ids, languages, choices or numbers only, never code, search text or file contents:
  - `run_tests` gains `duration_ms`, from pressing Run to the result (includes loading .NET on a first C# run).
  - `run_stopped` when the learner presses Stop, and `run_error` with the failure reason (`runner_start`, `busy`, `invalid-request`, `infrastructure`, `watchdog`), to spot runner problems.
  - `help_used` (hint or solution), `language_switch` (from, to), `code_reset`, `function_style` (normal or arrow/lambda).
  - `search_select` (the challenge picked from quick search, not the query), `report_problem_open` and `report_problem_sent` (whether code was included).
  - `progress_export`, `progress_import` (count of new solves) and `theme_change`.
