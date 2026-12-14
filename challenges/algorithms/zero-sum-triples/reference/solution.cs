using System;
using System.Collections.Generic;

public int[][] ZeroSumTriples(int[] numbers)
{
    var sorted = (int[])numbers.Clone();
    Array.Sort(sorted);
    var triples = new List<int[]>();
    for (int i = 0; i < sorted.Length - 2; i++)
    {
        if (i > 0 && sorted[i] == sorted[i - 1]) continue;
        int low = i + 1, high = sorted.Length - 1;
        while (low < high)
        {
            int sum = sorted[i] + sorted[low] + sorted[high];
            if (sum < 0) low++;
            else if (sum > 0) high--;
            else
            {
                triples.Add(new[] { sorted[i], sorted[low], sorted[high] });
                int matched = sorted[low];
                while (low < high && sorted[low] == matched) low++;
                high--;
            }
        }
    }
    return triples.ToArray();
}
