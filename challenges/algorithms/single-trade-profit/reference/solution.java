import java.util.*;

class Solution {
    public int bestProfit(int[] prices) {
        int best = 0, low = Integer.MAX_VALUE;
        for (int price : prices) {
            if (low != Integer.MAX_VALUE) best = Math.max(best, price - low);
            low = Math.min(low, price);
        }
        return best;
    }
}
