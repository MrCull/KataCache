import java.util.*;

class Solution {
    public int unpairedValue(int[] numbers) {
        int result = 0;
        for (int n : numbers) result ^= n;
        return result;
    }
}
