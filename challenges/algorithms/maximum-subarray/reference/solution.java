import java.util.*;

class Solution {
    public int maxSubarraySum(int[] numbers) {
        int best = numbers[0], ending = numbers[0];
        for (int i = 1; i < numbers.length; i++) {
            ending = Math.max(numbers[i], ending + numbers[i]);
            best = Math.max(best, ending);
        }
        return best;
    }
}
