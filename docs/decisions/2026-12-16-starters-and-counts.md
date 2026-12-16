# 16 December 2026: C# starters that match the task, and plainer counts

The playtest of e6f54b7 found three EF Core starters (Second page of products, Paid order lines, Revenue by category) projecting from `db.Customers`, when the task was about products or order lines. Paid order lines also clipped its signature, because at 62 characters it fell under the wrap rule while the code column for a query lab is narrower than that. Progress said "5 challenges" over a Solved list of 6, and a screen reader heard the hints tab as "Hints1/3". The owner agreed to the changes below. They amend the starter rules in `2026-12-16-feedback-pass.md`.

- **A query lab names the set its starter starts from:** `entry.startFrom` in `challenge.json`, checked against the model's sets. Where the brief names the source (customers in London, a page of products, paid order lines, order totals, customers who never ordered), the placeholder query starts there. Where choosing the source is the exercise (revenue by category, best seller per category, the customer spending report, highest spending customers), `startFrom` is `null`. The starter then lists the sets to choose from and shows how to build a row in a comment, and throws `NotImplementedException` until the learner writes the query. Its first run is unscored, as before, and each case shows the error.
- **Every query lab signature wraps the same way:** the context parameter always goes on its own line.
- **A C# signature wraps when its expression-bodied form wouldn't fit,** counting the trailing ` =>`, so both styles wrap alike.
- **`challenge:check` fails when any line of a C# starter, in either style, is over 66 characters.**
- Revisions don't change, as in the feedback pass. Progress and drafts stay, and an untouched draft of an old starter counts as edited.
- **Progress says both counts when they differ:** "You've solved 5 challenges (6 language solves)". Grouping a kata's languages under one row was left for later, because it changes how the Draft and Changed labels attach to rows.
- **The hints tab is heard as "Hints, 1 of 3 revealed".** It still shows "1/3". Hints stay score-neutral.

TypeScript starters can also run past 66 characters. They're left as they are: the playtest found no clipping there, and wrapping them needs the style toggle to convert multi-line signatures.
