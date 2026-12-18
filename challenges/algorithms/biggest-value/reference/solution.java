import java.util.*;

class Solution {
    public int biggestValue(int[] numbers) {
        int biggest = numbers[0];
        for (int n : numbers) biggest = Math.max(biggest, n);
        return biggest;
    }
}
