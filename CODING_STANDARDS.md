# Review standards

Judgement calls for reviewing a PR. Anything mechanical is already enforced by `npm run lint`, `typecheck`, `challenge:check`, `challenge:check:csharp` and e2e; this file covers what those can't decide. Cite the rule's heading in review comments.

## Challenge content

### Original
The statement, examples, test data, hints and explanation are written for this project. A classic problem (two sum, binary search) is fine; another site's wording, example values or test data are not. Classic sites' well-known examples count as copied, so pick fresh numbers. Adapted MIT/CC-BY material carries `provenance` with source and notes, plus a `THIRD-PARTY-NOTICES` entry.

### The contract is complete
A learner can solve it from `problem.md` alone. It states what to return in every case, including empty input, absence (`-1`, `[]`, `0`) and ties. It gives every input's bounds, says whether inputs may be changed, and gives the text unit (ASCII when text isn't the point). It explains any encoding the learner will see in results (lists head to tail, trees in level order).

### Bounds match the tests
The largest case in `cases.json` sits within the stated bounds and is close enough to them to be meaningful. Don't claim 100,000 entries if the biggest test has 10, and don't test beyond what the statement allows.

### Promises are testable or labelled
If the tests can't tell a fast solution from a slow one, say so ("a scan passes the tests but misses the point"). Don't imply a complexity limit is enforced when it isn't.

### Tests teach
Each test exists for a reason a learner can see from its id: a boundary, a trap, a size. The `checks/wrong-*.js` mistakes are the ones learners actually make, and each is caught by a case named for the trap. The natural alternative solutions sit in `checks/accepted-*.js`.

### Three languages, one behaviour
The C#, JS and TS references implement the same contract idiomatically (C#: `PascalCase` method, `int[]`, `ListNode?`; TS: strict types). None of them relies on behaviour that only one language has. The `javascript` track is the exception: it's about what JavaScript and TypeScript have and the others don't.

### Hints and explanation
Hints go from a nudge to nearly the approach, without code. The explanation gives the approach, time and space, and names the mistakes the tests catch. Plain UK English, short sentences, no "simply" or "obviously".

## Code

### Trust boundaries
Anything from the runner, a worker, storage or the network is validated before use, and grading happens only in the app. New messages get a parser in `packages/contracts` with tests.

### Security headers
Any change to CSP, `frame-ancestors`, origins or the iframe sandbox needs a decision file in `docs/decisions/` saying why, and e2e coverage of the new behaviour.

### Decisions recorded
A change that departs from `docs/brief/` or `docs/decisions/` adds a new dated file to `docs/decisions/`, including the trade-off. It never appends to an existing decision file, except a one-line reversal note.
