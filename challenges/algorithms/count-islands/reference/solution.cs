using System;
using System.Collections.Generic;

public int CountIslands(string[] grid)
{
    int rows = grid.Length, cols = rows > 0 ? grid[0].Length : 0;
    var seen = new bool[rows, cols];
    int islands = 0;
    var stack = new Stack<(int Row, int Col)>();
    for (int r = 0; r < rows; r++)
    for (int c = 0; c < cols; c++)
    {
        if (grid[r][c] != '#' || seen[r, c]) continue;
        islands++;
        seen[r, c] = true;
        stack.Push((r, c));
        while (stack.Count > 0)
        {
            var (y, x) = stack.Pop();
            foreach (var (ny, nx) in new[] { (y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1) })
            {
                if (ny < 0 || ny >= rows || nx < 0 || nx >= cols) continue;
                if (grid[ny][nx] == '#' && !seen[ny, nx])
                {
                    seen[ny, nx] = true;
                    stack.Push((ny, nx));
                }
            }
        }
    }
    return islands;
}
