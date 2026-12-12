1. Each node points forward. After reversing, each node should point at the node that used to come before it.
2. Walk the list keeping three references: the previous node, the current node, and the next node (save it before you overwrite `current.next`).
3. When the walk ends, the previous node is the new head.
