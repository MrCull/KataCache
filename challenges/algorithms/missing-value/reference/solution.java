import java.util.*;

class Solution {
    public int missingValue(int[] numbers) {
        int n = numbers.length;
        int missing = n * (n + 1) / 2;
        for (int value : numbers) missing -= value;
        return missing;
    }
}
