A node first hears the signal at the length of the shortest path to it from `start`, so the answer is the largest shortest-path distance, or `-1` if some node can't be reached.

Use Dijkstra's algorithm. Set the arrival time for `start` to zero and all others to infinity. Put `start` in a min-heap ordered by arrival time.

1. Take the earliest entry from the heap. If a faster route to that node has since been found, skip this old entry.
2. Otherwise its time is final. Any faster route would first have to reach an unsettled node even earlier, since delays are non-negative. That node would already be ahead in the heap.
3. Follow each outgoing link. If the current time plus its delay beats the recorded arrival at the destination, update that arrival and push a new entry. Equal times need no update, even on a zero-delay cycle.

When the heap is empty, any remaining infinity means a node is unreachable. Otherwise the largest recorded time is the answer.

Each node's outgoing links are scanned once. Even with repeated links, each node enters the heap at most 1,001 times. If its first candidate comes from a node settled at time `t`, that candidate is at most `t + 1,000`. Later candidates cannot be below `t`, and each improvement removes at least one millisecond. So the heap holds O(nodes) entries under these bounds. The total time is O((nodes + links) log nodes) and the adjacency lists and heap use O(nodes + links) space.

Scanning for the next node instead of using a heap also passes these tests, but takes O(nodes² + links) time.

The tests catch these mistakes:

- Breadth-first search by number of links finds the route with the fewest links, not the shortest delay (`detour-is-faster`).
- Treating the links as two-way lets the signal travel backwards (`one-way-links`).
- Returning the largest finite distance and ignoring nodes that were never reached, instead of `-1` (`unreachable-node`).
- Keeping only the first link between two nodes, when a later repeat is faster (`repeated-link`).
