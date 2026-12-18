import java.util.*;

class Solution {
    public int kthLargest(int[] numbers, int k) {
        PriorityQueue<Integer> top = new PriorityQueue<>();
        for (int n : numbers) {
            top.add(n);
            if (top.size() > k) top.poll();
        }
        return top.peek();
    }
}
