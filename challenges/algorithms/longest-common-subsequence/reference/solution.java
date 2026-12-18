import java.util.*;

class Solution {
    public int longestCommonSubsequence(String first, String second) {
        int[] row = new int[second.length() + 1];
        for (int i = 0; i < first.length(); i++) {
            int[] previous = row;
            row = new int[second.length() + 1];
            for (int j = 1; j <= second.length(); j++)
                row[j] = first.charAt(i) == second.charAt(j - 1) ? previous[j - 1] + 1 : Math.max(previous[j], row[j - 1]);
        }
        return row[second.length()];
    }
}
