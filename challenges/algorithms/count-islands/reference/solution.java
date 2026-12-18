import java.util.*;

class Solution {
    public int countIslands(String[] grid) {
        boolean[][] seen = new boolean[grid.length][];
        for (int r = 0; r < grid.length; r++) seen[r] = new boolean[grid[r].length()];
        int[][] steps = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        Deque<int[]> stack = new ArrayDeque<>();
        int islands = 0;
        for (int r = 0; r < grid.length; r++)
            for (int c = 0; c < grid[r].length(); c++) {
                if (grid[r].charAt(c) != '#' || seen[r][c]) continue;
                islands++;
                stack.push(new int[] {r, c});
                seen[r][c] = true;
                while (!stack.isEmpty()) {
                    int[] cell = stack.pop();
                    for (int[] step : steps) {
                        int nr = cell[0] + step[0], nc = cell[1] + step[1];
                        if (nr < 0 || nr >= grid.length || nc < 0 || nc >= grid[nr].length()) continue;
                        if (grid[nr].charAt(nc) != '#' || seen[nr][nc]) continue;
                        seen[nr][nc] = true;
                        stack.push(new int[] {nr, nc});
                    }
                }
            }
        return islands;
    }
}
