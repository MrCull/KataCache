Scan every cell. When you reach land that hasn't been visited, you've found a new island: add one to the count, then flood-fill from that cell, visiting every land cell reachable through up, down, left and right moves and marking each as visited. Later scans skip visited cells, so each island is counted exactly once. Every cell is visited a constant number of times, so it takes O(rows × columns) time, with O(rows × columns) extra space for the visited marks and the cells waiting to be explored.

Use an explicit stack or queue for the fill. Recursive depth-first search is shorter, but a big island can recurse deeper than the call stack allows.

Shortcuts that look only at a cell's top and left neighbours fail on shapes like a `U`, where two arms meet lower down.
