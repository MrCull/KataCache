import java.util.*;

class Solution {
    public boolean canFinishAll(int courseCount, int[][] prerequisites) {
        List<List<Integer>> outgoing = new ArrayList<>();
        for (int i = 0; i < courseCount; i++) outgoing.add(new ArrayList<>());
        int[] pending = new int[courseCount];
        for (int[] p : prerequisites) {
            outgoing.get(p[1]).add(p[0]);
            pending[p[0]]++;
        }
        Deque<Integer> ready = new ArrayDeque<>();
        for (int i = 0; i < courseCount; i++) if (pending[i] == 0) ready.push(i);
        int finished = 0;
        while (!ready.isEmpty()) {
            int done = ready.pop();
            finished++;
            for (int course : outgoing.get(done)) {
                pending[course]--;
                if (pending[course] == 0) ready.push(course);
            }
        }
        return finished == courseCount;
    }
}
