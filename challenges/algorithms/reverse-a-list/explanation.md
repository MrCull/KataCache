Walk the list once with two references: `previous` (initially `null`) and `current` (initially `head`). At each step, first save `current.next` in `next`, then point `current.next` back at `previous`, then move both forward: `previous = current`, `current = next`. When `current` is `null`, every link has been turned round and `previous` is the new head. That's O(n) time and O(1) extra space.

The order matters: overwrite `current.next` before saving it and you lose the rest of the list. Returning `head` at the end is another slip. `head` is now the tail, so you'd return a one-node list.

A recursive version also works and passes here, but it uses O(n) call-stack space, so on much longer lists it would run out of stack.
