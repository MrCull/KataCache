import java.util.*;

class KthLargestTracker {
    private final int k;
    // The k largest values so far, smallest on top.
    private final PriorityQueue<Integer> top = new PriorityQueue<>();

    public KthLargestTracker(int k, int[] values) {
        this.k = k;
        for (int value : values) add(value);
    }

    public int add(int value) {
        top.add(value);
        if (top.size() > k) top.poll();
        return top.peek();
    }
}
