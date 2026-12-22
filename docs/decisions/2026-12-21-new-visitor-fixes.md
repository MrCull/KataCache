# 21 December 2026: fixes from a new-visitor audit

The owner asked for an audit of the live site as a newcomer sees it, before sharing it more widely, and picked these fixes from it.

- **The welcome says what the site is.** It now says the challenges are free, run in the browser and need no account. On a first visit the catalogue says free and no account too. "I know the way." is now "Skip the tutorial", which says what it does.
- **The storage warning waits for a solve.** "This browser may clear your saved work" used to show on the first challenge a newcomer opened, before they had written anything. It now shows once this browser holds a solve. The trade-off: someone with only an unfinished draft isn't warned. The Progress page still explains it to everyone. This amends [progress backups](2026-12-14-progress-backups.md).
- **The social card names all six languages** and uses the welcome's woodblock art in place of the pixel-art ridge. This amends [search visibility](2026-12-17-search-visibility.md). When a language is added, redraw the card too (`scripts/og-card/card.html`).
- **Pair sum says "Also known as two sum"**, because its search title does, and its statement is rewritten in plainer words. The contract and tests are unchanged, so its revision stays at 1 and nobody loses a solve.

Reversed on 22 December 2026: the skip link says "I know the way." again, at the owner's request.
