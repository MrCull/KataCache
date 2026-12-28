# 28 December 2026: challenges on JavaScript and TypeScript themselves

The owner asked for what JavaScript and TypeScript tutorials teach and the site didn't: closures, callbacks, promises, timers, objects and types. Every challenge until now used a signature of plain values that all five languages share, which can't express any of these.

- **A third track, `javascript`, with 16 challenges** in JavaScript and TypeScript only: Run only once, Group items by key, Flatten a nested array, Write Pick (Easy); Remember past results, Event emitter, Debounce, Throttle, Write Promise.all, Curry a function, Compare by value, Retry a failed job, Write ReturnType (Medium); Limit promises at once, Make everything optional, Read names from a route (Hard). The type puzzles are TypeScript only. The linked list challenges stay.
- **A case is a short test in code** (`script` entries), rather than new value types for functions and objects. The learner sees the test, what it should return and what theirs returned. It covers every idea above with one mechanism, and reads like the tests people write at work.
- **Time is pretend.** Timers and `Date` share a clock that jumps to the next timer when nothing is left to do, after pending promises, as an event loop would. A test that waits 10 seconds takes no time, and results are the same on any device. Real timers would be slow and would fail at random. They exist only in these challenges: elsewhere the engine still has none.
- **Built-ins that would give the answer away are switched off** (`Promise.all`, `Array.prototype.flat`, `Object.groupBy`), and say so when called.
- **Type puzzles are marked by Monaco's TypeScript worker, in the app.** Nothing runs. That is still the app doing the grading, and it avoids sending a compiler to the runner. A case passes when TypeScript finds the two types identical.
- **TypeScript now compiles on phones.** The plain editor used to send TypeScript as it was typed, so any type annotation, the starter's included, was a syntax error. Run now borrows Monaco's compiler without its editor, which reports type errors too. This replaces "TypeScript needs the desktop editor" in `2026-12-12-js-first-and-csp.md`.
- **Run only once is Easy, not Basics** (owner request, the same day). Returning a function that remembers something is a technique to learn first, and a result of `undefined` or `0` catches people out. The other 15 were checked against the ladder in `docs/authoring.md` and stay where they are.

Not included: `fetch` and page (DOM) exercises. The runner has neither, and pretending would test the pretence.

Trade-offs: the tests can be read, so a learner could write code that only satisfies them. That was already true of every case. A phone downloads Monaco (about as much as a desktop does) on its first TypeScript run. Two types that behave alike but are written differently, such as `A & B` and one merged object, count as different.
