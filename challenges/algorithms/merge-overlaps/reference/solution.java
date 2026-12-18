import java.util.*;

class Solution {
    public int[][] mergeOverlaps(int[][] intervals) {
        int[][] ordered = intervals.clone();
        Arrays.sort(ordered, (a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(a[1], b[1]));
        List<int[]> merged = new ArrayList<>();
        for (int[] interval : ordered) {
            int[] last = merged.isEmpty() ? null : merged.get(merged.size() - 1);
            if (last != null && interval[0] <= last[1]) last[1] = Math.max(last[1], interval[1]);
            else merged.add(new int[] {interval[0], interval[1]});
        }
        return merged.toArray(new int[0][]);
    }
}
