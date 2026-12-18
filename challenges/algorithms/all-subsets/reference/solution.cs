using System;
using System.Collections.Generic;

public int[][] AllSubsets(int[] numbers)
{
    var values = (int[])numbers.Clone();
    Array.Sort(values);
    var subsets = new List<int[]>();
    var current = new List<int>();
    for (int size = 0; size <= values.Length; size++)
        Choose(0, size);
    return subsets.ToArray();

    void Choose(int start, int remaining)
    {
        if (remaining == 0)
        {
            subsets.Add(current.ToArray());
            return;
        }
        for (int i = start; i <= values.Length - remaining; i++)
        {
            current.Add(values[i]);
            Choose(i + 1, remaining - 1);
            current.RemoveAt(current.Count - 1);
        }
    }
}
