# Network propagation delay

A network has `nodeCount` nodes, numbered `0` to `nodeCount − 1`. Each entry of `links` is a triple `[from, to, delay]`: a one-way link that carries a signal from node `from` to node `to` in `delay` milliseconds. At time `0`, node `start` sends a signal, and every node that receives it passes it on along all of its outgoing links straight away.

Return the time at which the last node first receives the signal. If some node never receives it, return `-1`. The start node has the signal at time `0`, so a network of one node returns `0`.

- `nodeCount = 4`, `links = [[0,1,6],[0,2,2],[2,1,3],[1,3,1]]`, `start = 0` returns `6`. Node 1 hears the signal at time 5 by way of node 2, sooner than the direct link, and node 3 hears it at time 6.
- `nodeCount = 3`, `links = [[1,0,4],[1,2,4]]`, `start = 0` returns `-1`: links are one-way, so nothing leaves node 0.

There are 1 to 1,000 nodes and 0 to 10,000 links. Each delay is 0 to 1,000. Links can repeat with different delays, and a link may lead from a node back to itself. `start` is a valid node. Leave `links` unchanged. Aim for O((nodes + links) log nodes) time.
