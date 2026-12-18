using System;

public int Rainwater(int[] heights)
{
    int left = 0, right = heights.Length - 1;
    int leftWall = 0, rightWall = 0, total = 0;
    while (left <= right)
    {
        if (leftWall <= rightWall)
        {
            int bar = heights[left++];
            leftWall = Math.Max(leftWall, bar);
            total += leftWall - bar;
        }
        else
        {
            int bar = heights[right--];
            rightWall = Math.Max(rightWall, bar);
            total += rightWall - bar;
        }
    }
    return total;
}
