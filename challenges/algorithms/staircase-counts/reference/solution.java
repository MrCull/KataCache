import java.util.*;

class Solution {
    public int countWays(int steps) {
        int a = 1, b = 1;
        for (int i = 0; i < steps; i++) {
            int next = a + b;
            a = b;
            b = next;
        }
        return a;
    }
}
