import java.util.*;

class Solution {
    public int countWays(int steps) {
        int previous = 1, current = 1;
        for (int i = 2; i <= steps; i++) {
            int next = previous + current;
            previous = current;
            current = next;
        }
        return current;
    }
}
