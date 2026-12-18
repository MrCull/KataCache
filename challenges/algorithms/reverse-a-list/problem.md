# Reverse a list

`head` is the first node of a singly linked list, or `null` for an empty list. Each node is a `ListNode` with a `val` and a `next` pointer. Reverse the list and return the new head, which is the old last node. Return `null` for an empty list.

- The list `6 → 1 → 8 → 3` becomes `3 → 8 → 1 → 6`.
- The list `10 → 20` becomes `20 → 10`.

In the examples and test results, a list is written as its values from head to tail: `[6,1,8,3]`, with `[]` for an empty list. The list holds 0 to 1,000 nodes with signed 32-bit integer values. You may relink the nodes you're given rather than create new ones. Aim for O(n) time and O(1) extra space.
