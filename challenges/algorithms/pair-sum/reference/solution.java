import java.util.*;

class Solution {
    public int[] pairSum(int[] numbers, int target) {
        // Walk from the end, so the last pair found has the smallest i, then the smallest j.
        Map<Integer, Integer> nearest = new HashMap<>();
        int[] pair = new int[0];
        for (int i = numbers.length - 1; i >= 0; i--) {
            Integer j = nearest.get(target - numbers[i]);
            if (j != null) pair = new int[] { i, j };
            nearest.put(numbers[i], i);
        }
        return pair;
    }
}
