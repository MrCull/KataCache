using System;

public int[] SpiralOrder(int[][] grid)
{
    if (grid.Length == 0) return [];
    var output = new int[grid.Length * grid[0].Length];
    int index = 0;
    int top = 0, bottom = grid.Length - 1, left = 0, right = grid[0].Length - 1;
    while (top <= bottom && left <= right)
    {
        for (int c = left; c <= right; c++) output[index++] = grid[top][c];
        top++;
        for (int r = top; r <= bottom; r++) output[index++] = grid[r][right];
        right--;
        if (top <= bottom)
        {
            for (int c = right; c >= left; c--) output[index++] = grid[bottom][c];
            bottom--;
        }
        if (left <= right)
        {
            for (int r = bottom; r >= top; r--) output[index++] = grid[r][left];
            left++;
        }
    }
    return output;
}
