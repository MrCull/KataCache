import java.util.*;

class Solution {
    public int longestConsecutiveRun(int[] numbers) {
        Set<Integer> values = new HashSet<>();
        for (int n : numbers) values.add(n);
        int best = 0;
        for (int start : values) {
            if (values.contains(start - 1)) continue;
            int end = start + 1;
            while (values.contains(end)) end++;
            best = Math.max(best, end - start);
        }
        return best;
    }
}
