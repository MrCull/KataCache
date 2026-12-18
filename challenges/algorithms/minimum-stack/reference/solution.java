import java.util.*;

class MinimumStack {
    // Each entry holds a value and the smallest value at or below it.
    private final Deque<int[]> stack = new ArrayDeque<>();

    public void push(int value) {
        int smallest = stack.isEmpty() ? value : Math.min(value, stack.peek()[1]);
        stack.push(new int[] {value, smallest});
    }

    public int pop() {
        return stack.pop()[0];
    }

    public int peek() {
        return stack.peek()[0];
    }

    public int minimum() {
        return stack.peek()[1];
    }
}
