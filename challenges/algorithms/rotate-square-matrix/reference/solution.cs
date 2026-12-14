using System;

public int[][] RotateClockwise(int[][] grid)
{
    int n = grid.Length;
    var rotated = new int[n][];
    for (int r = 0; r < n; r++)
    {
        rotated[r] = new int[n];
        for (int c = 0; c < n; c++)
            rotated[r][c] = grid[n - 1 - c][r];
    }
    return rotated;
}
