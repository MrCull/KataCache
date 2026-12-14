1. Each node first hears the signal at the length of its shortest path from `start`. The answer is the longest of those shortest paths.
2. The node with the smallest known arrival time that you haven't settled yet can't be reached any sooner. Why not?
3. This is Dijkstra's algorithm. Keep the best known time for each node and a priority queue of nodes to settle; when you settle a node, try each outgoing link to improve its neighbour's time.
