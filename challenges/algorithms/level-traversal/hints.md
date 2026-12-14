1. Which nodes do you need in hand to produce the next level?
2. A queue gives you nodes in the order they were found. Children found while reading one level make up the next level.
3. Before reading a level, note how many nodes are waiting: exactly that many belong to this level. Read them, queueing each one's left child and then its right child.
