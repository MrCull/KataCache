using System;

public bool CanReachEnd(int[] jumps)
{
    int reach = 0;
    for (int i = 0; i < jumps.Length; i++)
    {
        if (i > reach) return false;
        reach = Math.Max(reach, i + jumps[i]);
    }
    return true;
}
