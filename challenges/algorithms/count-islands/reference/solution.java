import java.util.*;

class Solution {
    public int countIslands(String[] grid) {
        boolean[][] seen = new boolean[grid.length][];
        for (int r = 0; r < grid.length; r++) seen[r] = new boolean[grid[r].length()];
        int islands = 0;
        for (int r = 0; r < grid.length; r++)
            for (int c = 0; c < grid[r].length(); c++) {
                if (grid[r].charAt(c) != '#' || seen[r][c]) continue;
                islands++;
                Deque<int[]> stack = new ArrayDeque<>();
                stack.push(new int[] {r, c});
                seen[r][c] = true;
                while (!stack.isEmpty()) {
                    int[] cell = stack.pop();
                    int[][] around = {{cell[0] - 1, cell[1]}, {cell[0] + 1, cell[1]}, {cell[0], cell[1] - 1}, {cell[0], cell[1] + 1}};
                    for (int[] next : around) {
                        int nr = next[0], nc = next[1];
                        if (nr < 0 || nr >= grid.length || nc < 0 || nc >= grid[nr].length()) continue;
                        if (grid[nr].charAt(nc) != '#' || seen[nr][nc]) continue;
                        seen[nr][nc] = true;
                        stack.push(next);
                    }
                }
            }
        return islands;
    }
}
