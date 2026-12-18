import java.util.*;

class Solution {
    public int rainwater(int[] heights) {
        int left = 0, right = heights.length - 1, low = 0, high = 0, total = 0;
        while (left <= right) {
            if (low <= high) {
                low = Math.max(low, heights[left]);
                total += low - heights[left++];
            } else {
                high = Math.max(high, heights[right]);
                total += high - heights[right--];
            }
        }
        return total;
    }
}
