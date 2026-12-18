import java.util.*;

class Solution {
    public int editDistance(String source, String target) {
        int[] row = new int[target.length() + 1];
        for (int j = 0; j < row.length; j++) row[j] = j;
        for (int i = 1; i <= source.length(); i++) {
            int[] previous = row;
            row = new int[target.length() + 1];
            row[0] = i;
            for (int j = 1; j <= target.length(); j++) {
                int change = previous[j - 1] + (source.charAt(i - 1) == target.charAt(j - 1) ? 0 : 1);
                row[j] = Math.min(change, Math.min(previous[j] + 1, row[j - 1] + 1));
            }
        }
        return row[target.length()];
    }
}
