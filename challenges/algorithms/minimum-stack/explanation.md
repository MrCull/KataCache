Remember, for every position in the stack, the minimum of everything at or below it. Because a stack only changes at the top, that minimum never goes stale: when you pop, the entry underneath still holds the minimum of what's left.

Store pairs `(value, minimumSoFar)`. To push `v`, the new pair's minimum is `v` if the stack is empty, and otherwise the smaller of `v` and the top pair's minimum. `pop` and `peek` use the top pair's value, and `minimum` its stored minimum. The stack uses O(n) space. Reading or removing the top takes O(1) time. With a growable array, a push occasionally copies the array to make room, so pushes take O(1) time on average across a sequence of operations (amortised).

A common variant keeps a second stack that only receives values that are less than *or equal to* the current minimum, and pops it when the popped value equals its top. That saves space when the minimum rarely changes. With a strict "less than" test it breaks on repeated minimums: push 2, push 2, pop, and the second stack is already empty.

Scanning the stack in `minimum` gives the right answers, but in O(n) time per call.
