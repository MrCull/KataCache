import java.util.*;

class Solution {
    public int[] daysUntilWarmer(int[] temperatures) {
        int[] days = new int[temperatures.length];
        Deque<Integer> waiting = new ArrayDeque<>();
        for (int i = 0; i < temperatures.length; i++) {
            while (!waiting.isEmpty() && temperatures[waiting.peek()] < temperatures[i]) {
                int j = waiting.pop();
                days[j] = i - j;
            }
            waiting.push(i);
        }
        return days;
    }
}
