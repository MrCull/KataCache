using System;
using System.Collections.Generic;

public int[][] MergeOverlaps(int[][] intervals)
{
    var sorted = (int[][])intervals.Clone();
    Array.Sort(sorted, (a, b) => a[0].CompareTo(b[0]));
    var merged = new List<int[]>();
    foreach (var range in sorted)
    {
        if (merged.Count > 0 && range[0] <= merged[^1][1])
            merged[^1][1] = Math.Max(merged[^1][1], range[1]);
        else
            merged.Add(new[] { range[0], range[1] });
    }
    return merged.ToArray();
}
