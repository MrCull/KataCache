using System;

public int CountWays(int steps)
{
    int previous = 1, current = 1;
    for (int i = 2; i <= steps; i++)
        (previous, current) = (current, previous + current);
    return current;
}
