import java.util.*;

class Solution {
    public int propagationDelay(int nodeCount, int[][] links, int start) {
        List<List<int[]>> edges = new ArrayList<>();
        for (int i = 0; i < nodeCount; i++) edges.add(new ArrayList<>());
        for (int[] link : links) edges.get(link[0]).add(new int[] {link[1], link[2]});
        // Entries are {time, node}, earliest first.
        PriorityQueue<int[]> queue = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        queue.add(new int[] {0, start});
        boolean[] seen = new boolean[nodeCount];
        int reached = 0;
        while (!queue.isEmpty()) {
            int[] next = queue.poll();
            if (seen[next[1]]) continue;
            seen[next[1]] = true;
            if (++reached == nodeCount) return next[0];
            for (int[] edge : edges.get(next[1])) if (!seen[edge[0]]) queue.add(new int[] {next[0] + edge[1], edge[0]});
        }
        return -1;
    }
}
