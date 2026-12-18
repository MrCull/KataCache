import java.util.*;

class Solution {
    public int longestDistinctRun(String text) {
        Map<Character, Integer> last = new HashMap<>();
        int start = 0, best = 0;
        for (int i = 0; i < text.length(); i++) {
            Integer seen = last.get(text.charAt(i));
            if (seen != null) start = Math.max(start, seen + 1);
            best = Math.max(best, i - start + 1);
            last.put(text.charAt(i), i);
        }
        return best;
    }
}
