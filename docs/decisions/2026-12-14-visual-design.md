# 14 December 2026: visual design (Flex 2)

The owner looked at three rounds of mockups and chose **Flex 2**: colourful icon tiles on clean hairline cards, with a soft light that follows the pointer. The final mockup is the reference for the restyle. Its source is in [`docs/design/flex-2/`](../design/flex-2/): open `index.html` in a browser. The live app keeps its current look until the restyle PRs land.

## Layout

- **The language is chosen first.** On a first visit, a picker asks which language to practise. After that, the language switch is the first control on the catalogue (top left, "I'm practising C# / JavaScript / TypeScript") and sits next to the challenge title on the solve page. The owner noticed that a switch on the right is the last thing people look at.
- **The catalogue has a list view and a card view.** Switching glides each challenge from its old place to its new one, so the page never jumps. Both views stay grouped by difficulty.
- **Each challenge has an icon**, coloured by its main topic so that a colour always means the same kind of problem. An `icon` field in `challenge.json` names an icon from an open icon set (Lucide, ISC licence). The content check rejects unknown names, and a missing icon falls back to one for the topic.
- **Light and dark themes only**, starting in light (see `2026-12-14-light-by-default.md`) until the learner picks one with the sun/moon button. The editor follows the theme. **High contrast is dropped for now**, which overrides the brief (`03-interface.md`) and the kickoff stack note. We still target WCAG 2.2 AA in both themes.

## Navigation

- No search button in the top bar. The catalogue's filter box stays, and **Ctrl+K (⌘K on a Mac) opens quick search from anywhere**, including mid-solve.
- The top nav's "Workspace" becomes **"Continue: <last challenge>"**, a link back to the last challenge opened.
- Shortcut hints show **Ctrl on Windows and Linux, and ⌘ on Macs**.

## Solving

- The problem pane has **Description, Hints and Solutions tabs**. Hints are revealed one at a time. Solutions shows the reference solution and explanation behind an **"Are you sure?"** step.
- **Tags, not penalties.** Revealing any hint adds a **"Hint used"** tag to the solve. Revealing the solution before solving adds **"Solution revealed"**. Neither changes the score, and a tagged solve still counts as solved and for the streak. Revealing the solution after solving adds no tag. **Reset and a clean re-solve clear the tags.** Tags show on the solved panel and as a chip on the catalogue card. This keeps the brief's "track hints separately without penalising exploration" (`07-progress.md`).
- **The solved panel** offers Next challenge, "Try it in <another language>" and "Compare with the reference".
- **Phones** keep Problem and Code tabs, with Run and Submit fixed at the bottom of the screen.

## Streak

- A **day streak** shows in the top bar and the progress stats. A day counts when the learner passes all tests at least once (re-solves included), by their local date. **Missing a day resets the streak to 0.** The brief says "no streak penalties" (`03-interface.md`). The owner chose a strict streak anyway: it never affects scores, progress or anything else, and is only a counter.

Accent changed from coral to deep teal on 16 December 2026: see [2026-12-16-teal-accent.md](2026-12-16-teal-accent.md).
