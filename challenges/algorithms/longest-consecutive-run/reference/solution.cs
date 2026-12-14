using System;
using System.Collections.Generic;

public int LongestConsecutiveRun(int[] numbers)
{
    var present = new HashSet<int>(numbers);
    int best = 0;
    foreach (int start in present)
    {
        if (present.Contains(start - 1)) continue;
        int length = 1;
        while (present.Contains(start + length)) length++;
        best = Math.Max(best, length);
    }
    return best;
}
