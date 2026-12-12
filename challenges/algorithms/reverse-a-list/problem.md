# Reverse a list

`head` is the first node of a singly linked list, or `null` for an empty list. Each node is a `ListNode` with a `val` and a `next` pointer. Reverse the list and return the new head, which is the old last node.

- The list `1 → 2 → 3 → 4` becomes `4 → 3 → 2 → 1`.
- The list `10 → 20` becomes `20 → 10`.

In the examples and test results, a list is written as its values from head to tail: `[1,2,3,4]`, with `[]` for an empty list. The list holds 0 to 1,000 nodes. You may relink the nodes you're given rather than create new ones. Aim for O(n) time and O(1) extra space.
