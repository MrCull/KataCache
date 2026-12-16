# 16 December 2026: EF Core results that fit their data

The playtest of e6f54b7 opened a passing case of Customer spending report at about 1,350 px. Expected showed most of its columns, but Your result showed only its first column before scrolling sideways. The SQL was only reachable by opening a case and scrolling past both tables. The owner agreed to the changes below. They amend the query lab case layout in `2026-12-16-feedback-pass.md`.

- **Expected and Your result sit side by side only when both fit.** The page measures each table's natural width against the room it has, and stacks them, each at the full width, when they don't. It measures again when the room changes (the divider, the window). A rule such as "stack above four columns" was considered and left out, because the room changes with the divider and the window.
- **A passing case shows one table,** the learner's rows, under "✓ Your result matches expected". Two identical tables side by side were twice the reading for no information.
- **View SQL sits in the run summary** for a pass and a failure. It opens the first failing case, or the first case on a full pass, and scrolls to its SQL. Each query lab case also has a small SQL link on its row, which opens that case at its SQL.
- **No Expand results button yet.** Stacking fixes the width problem, and the divider already gives Results more height. We'll add one if a wide result still feels cramped.

Tabs (Differences / Rows / SQL) were considered and left out, because they would hide the side-by-side comparison that the feedback pass deliberately put first.
