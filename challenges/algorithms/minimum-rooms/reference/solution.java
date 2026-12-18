import java.util.*;

class Solution {
    public int minimumRooms(int[][] meetings) {
        int[] starts = new int[meetings.length], ends = new int[meetings.length];
        for (int i = 0; i < meetings.length; i++) {
            starts[i] = meetings[i][0];
            ends[i] = meetings[i][1];
        }
        Arrays.sort(starts);
        Arrays.sort(ends);
        // A meeting that ends when another starts frees its room first.
        int rooms = 0, best = 0, e = 0;
        for (int start : starts) {
            while (ends[e] <= start) {
                e++;
                rooms--;
            }
            best = Math.max(best, ++rooms);
        }
        return best;
    }
}
