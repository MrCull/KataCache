# 20 December 2026: skip a challenge for now

The owner asked for a subtle way to leave a challenge at a level for later, when the level has others left, and for it to come back before the level ends.

- **"Skip for now" sits beside the level meter** on the solve page, as a quiet dotted link. It shows only while this challenge is unsolved and another challenge at the same level, in this language, is too. It goes to that challenge: the same one Continue would pick. Guided paths and the tutorial keep their own order, so it doesn't show there.
- **Nothing is stored.** A skipped challenge is simply unsolved, and Continue now finishes a level before moving up in every language, wrapping round to unsolved challenges earlier in the level. C# already did this, to bring back EF labs it passed over for variety. So a skipped challenge comes back as the level's last suggestion, in catalogue order rather than at random.
- Trade-off: a learner who opens a challenge out of order from the catalogue is now sent back to the rest of its level before moving up, where before JavaScript, TypeScript, Python, Java and SQL went on in catalogue order.
