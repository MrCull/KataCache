using System;
using System.Collections.Generic;

public int[] SpiralOrder(int[][] grid)
{
    var output = new List<int>();
    if (grid.Length == 0) return output.ToArray();
    int top = 0, bottom = grid.Length - 1, left = 0, right = grid[0].Length - 1;
    while (top <= bottom && left <= right)
    {
        for (int c = left; c <= right; c++) output.Add(grid[top][c]);
        top++;
        for (int r = top; r <= bottom; r++) output.Add(grid[r][right]);
        right--;
        if (top <= bottom)
        {
            for (int c = right; c >= left; c--) output.Add(grid[bottom][c]);
            bottom--;
        }
        if (left <= right)
        {
            for (int r = bottom; r >= top; r--) output.Add(grid[r][left]);
            left++;
        }
    }
    return output.ToArray();
}
