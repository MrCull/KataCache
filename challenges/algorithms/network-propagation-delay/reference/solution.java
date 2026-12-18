import java.util.*;

class Solution {
    public int propagationDelay(int nodeCount, int[][] links, int start) {
        List<List<int[]>> outgoing = new ArrayList<>();
        for (int i = 0; i < nodeCount; i++) outgoing.add(new ArrayList<>());
        for (int[] link : links) outgoing.get(link[0]).add(link);

        int[] arrival = new int[nodeCount];
        Arrays.fill(arrival, Integer.MAX_VALUE);
        arrival[start] = 0;
        // Entries are {time, node}, earliest first.
        PriorityQueue<int[]> queue = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        queue.add(new int[] {0, start});
        while (!queue.isEmpty()) {
            int[] next = queue.poll();
            int time = next[0], node = next[1];
            if (time > arrival[node]) continue;
            for (int[] link : outgoing.get(node)) {
                int target = link[1], candidate = time + link[2];
                if (candidate < arrival[target]) {
                    arrival[target] = candidate;
                    queue.add(new int[] {candidate, target});
                }
            }
        }

        int last = 0;
        for (int time : arrival) {
            if (time == Integer.MAX_VALUE) return -1;
            last = Math.max(last, time);
        }
        return last;
    }
}
