import java.util.*;

class Solution {
    public int[][] rotateClockwise(int[][] grid) {
        int n = grid.length;
        int[][] rotated = new int[n][n];
        for (int r = 0; r < n; r++)
            for (int c = 0; c < n; c++) rotated[c][n - 1 - r] = grid[r][c];
        return rotated;
    }
}
