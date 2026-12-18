# Merge sorted lists

`first` and `second` are the heads of two singly linked lists, each sorted from smallest to largest value, or `null` (`None` in Python) for an empty list. Each node is a `ListNode` with a `val` and a `next` pointer. Merge them into one list sorted from smallest to largest, holding every node of both lists, and return its head. Equal values are all kept.

- `2 → 5 → 9` and `3 → 5 → 12` merge into `2 → 3 → 5 → 5 → 9 → 12`.
- An empty list and `4 → 7` merge into `4 → 7`.

In the examples and test results, a list is written as its values from head to tail: `[2,5,9]`, with `[]` for an empty list. Each list holds 0 to 500 nodes, and values are 32-bit signed integers. You may relink the nodes you're given rather than create new ones. Aim for O(n + m) time and O(1) extra space.
