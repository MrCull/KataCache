# 14 December 2026: one Run tests button

The owner found Run examples and Submit confusing, and expected learners would too. The solve page now has one **Run tests** button. This overrides the brief's separate "Run examples" and "Submit all" (`03-interface.md`, `07-progress.md`).

- **Every run tests every case:** the examples and the rest. The results list the examples first, under "Examples", then "More tests", so a learner can tell a case they could see from one they didn't think of. The extra cases stay off the Problem tab: finding the edge cases yourself is the point, and listing them invites hard-coding.
- **Every finished run is graded and saved,** as Submit was: an attempt, the score and Best, and on a full pass the completion panel and the day's streak. A compile error is saved too, with score 0. The newest 20 attempts are kept, plus the first pass and the best, so frequent runs push out nothing that matters.
- **The same code can't run twice.** After a finished run the button stays off until the code text changes, and a line says "Change your code to run again". Undoing back to exactly the code that ran counts as unchanged. A stopped run, a runner fault or a timeout saved nothing, so the button stays on. After a reload the results are gone, so the button is on.
- **Completion stats show one "Runs" count.** The separate submits counter is gone from the activity record and from backups, without a migration, because nobody had used the site yet.
- **Shortcuts:** Ctrl/⌘+Enter runs the tests, and so does Ctrl/⌘+Shift+Enter, the old Submit shortcut.
- **Phone:** the fixed bottom bar holds Run tests, wide, and Stop.
- Challenge files keep the `"example"` and `"submit"` case groups. Only the app's wording changed.

Amended on 15 December 2026: a run of the untouched starter isn't scored and leaves Run on. See [the first run of the starter](2026-12-15-first-run-of-the-starter.md).
