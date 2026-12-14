A node first hears the signal at the length of the shortest path to it from `start`, so the answer is the largest shortest-path distance, or `-1` if some node can't be reached.

Delays are never negative, so Dijkstra's algorithm finds all the distances. Start with distance `0` for `start` and infinity elsewhere. Repeatedly settle the unsettled node with the smallest distance: no other route can reach it sooner, because every other route goes through a node that's already at least as far away. Then relax its outgoing links: if going through this node gives a neighbour a smaller distance, record it.

With a priority queue (a binary heap) this is O((nodes + links) log nodes). C# has `PriorityQueue`. In JavaScript or TypeScript, with at most 1,000 nodes, scanning an array for the smallest unsettled node each time is O(nodes² + links), about a million steps, and that's simpler than writing a heap.

Bellman–Ford, which relaxes every link up to `nodes − 1` times, also works and handles negative delays, but it's O(nodes × links).

The tests catch these mistakes:

- Breadth-first search by number of links finds the route with the fewest links, not the shortest delay (`detour-is-faster`).
- Treating the links as two-way lets the signal travel backwards (`one-way-links`).
- Returning the largest finite distance and ignoring nodes that were never reached, instead of `-1` (`unreachable-node`).
- Keeping only the first link between two nodes, when a later repeat is faster (`repeated-link`).
