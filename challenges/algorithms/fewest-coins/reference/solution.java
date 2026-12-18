import java.util.*;

class Solution {
    public int fewestCoins(int[] coins, int amount) {
        int[] best = new int[amount + 1];
        Arrays.fill(best, amount + 1);
        best[0] = 0;
        for (int coin : coins) {
            for (int total = coin; total <= amount; total++) {
                best[total] = Math.min(best[total], best[total - coin] + 1);
            }
        }
        return best[amount] <= amount ? best[amount] : -1;
    }
}
