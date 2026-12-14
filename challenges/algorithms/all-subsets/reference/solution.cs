using System;
using System.Collections.Generic;

public int[][] AllSubsets(int[] numbers)
{
    var values = (int[])numbers.Clone();
    Array.Sort(values);
    var subsets = new List<int[]>();
    var current = new List<int>();
    Choose(values, 0, current, subsets);
    subsets.Sort(CompareSubsets);
    return subsets.ToArray();
}

private static void Choose(int[] values, int i, List<int> current, List<int[]> subsets)
{
    if (i == values.Length)
    {
        subsets.Add(current.ToArray());
        return;
    }
    current.Add(values[i]);
    Choose(values, i + 1, current, subsets);
    current.RemoveAt(current.Count - 1);
    Choose(values, i + 1, current, subsets);
}

private static int CompareSubsets(int[] a, int[] b)
{
    if (a.Length != b.Length) return a.Length.CompareTo(b.Length);
    for (int i = 0; i < a.Length; i++)
        if (a[i] != b[i]) return a[i].CompareTo(b[i]);
    return 0;
}
