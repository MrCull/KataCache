# 16 December 2026: the list higher, failures first, roomier C#

A review of the live e601546 build (desktop, about 1363×900) liked the look and the EF Core path, and found that the first challenge sat at the bottom of the first screen, a failed query lab case showed its dataset before the comparison, and C# was clipped. The owner agreed to all of the changes below. Layout and wording change; the visual design stays.

**Catalogue**

- **The language picker sits beside the Challenges heading,** with search and difficulty right under it. The first warm-up now shows in the first screen.
- **Progress is one quiet line beside the count** ("Solved in JavaScript: 0/44 · In progress · Day streak"), not a panel above the list.
- **A guided path in another language is a one-line teaser** (eyebrow, title, its Start or Continue link and count), below the filters. In its own language it's the full card with its steps, as before (`2026-12-16-guided-paths.md`).

**Solve page**

- **A failed query lab case leads with why, then Expected and Your result side by side** (stacked when narrow), **then the SQL** under its own heading, open. **The dataset is collapsed** behind a click, and console output comes last. The judge returns the SQL as its own field (`CaseVerdict.sql`) instead of inside `detail`.
- **The editor and Results start at 50/50,** not 60/40. A split someone already dragged is kept. Results don't move by themselves after a run: a layout that shifts under the pointer is worse than one more drag.
- **The code column is a little wider:** 4:7 against the problem, from 2:3. A draggable left/right divider was considered and left out: a second divider is a lot of code and testing for what wrapping fixes.
- **C# starters wrap.** A signature over 66 characters puts its parameters on the next line, and a query lab's starter is one operator a line (`db.Customers` then `.Select(row => new Row { … })`), one field a line, so a `.Where` or `.OrderBy` goes on its own line. Revisions don't change: progress and drafts stay. An untouched draft of the old starter now counts as edited, so its next run is scored. The style toggle indents from the line the method's name is on, so wrapped signatures convert both ways.
- **C#'s first run says "Preparing C#…",** then "Running tests… 3 of 10" as results arrive. It no longer promises a time ("This takes a few seconds"), which a slow connection broke. This amends `2026-12-15-first-run-of-the-starter.md`.

**Progress**

- **With nothing run yet, the empty state offers "Continue: <challenge>"** for the challenge opened last (the same one the header's Continue link names), with "or browse challenges" beside it. With no challenge opened, the old line stays.
- **The storage warnings are calmer.** "This browser may clear your work" is muted text. "This browser isn't letting the site save" stays plainly visible, as a neutral notice rather than red, because work really is lost when that tab closes.

Amended on 16 December 2026 by [Browsing and solving challenges](2026-12-16-practice-workspace.md).
