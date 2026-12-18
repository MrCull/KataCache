import java.util.*;

class Solution {
    public int rainwater(int[] heights) {
        int left = 0, right = heights.length - 1;
        int leftWall = 0, rightWall = 0, total = 0;
        while (left <= right) {
            if (leftWall <= rightWall) {
                int bar = heights[left++];
                leftWall = Math.max(leftWall, bar);
                total += leftWall - bar;
            } else {
                int bar = heights[right--];
                rightWall = Math.max(rightWall, bar);
                total += rightWall - bar;
            }
        }
        return total;
    }
}
