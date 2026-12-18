import java.util.*;

class Solution {
    public int[] spiralOrder(int[][] grid) {
        List<Integer> result = new ArrayList<>();
        int top = 0, bottom = grid.length, left = 0, right = grid.length == 0 ? 0 : grid[0].length;
        while (top < bottom && left < right) {
            for (int c = left; c < right; c++) result.add(grid[top][c]);
            top++;
            right--;
            for (int r = top; r < bottom; r++) result.add(grid[r][right]);
            if (top < bottom) {
                bottom--;
                for (int c = right - 1; c >= left; c--) result.add(grid[bottom][c]);
            }
            if (left < right) {
                for (int r = bottom - 1; r >= top; r--) result.add(grid[r][left]);
                left++;
            }
        }
        int[] order = new int[result.size()];
        for (int i = 0; i < order.length; i++) order[i] = result.get(i);
        return order;
    }
}
