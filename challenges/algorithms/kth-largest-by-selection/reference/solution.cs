using System;
using System.Collections.Generic;

public int KthLargest(int[] numbers, int k)
{
    var values = new List<int>(numbers);
    int rank = k;
    while (true)
    {
        int pivot = values[values.Count / 2];
        var larger = values.FindAll(v => v > pivot);
        var smaller = values.FindAll(v => v < pivot);
        int equal = values.Count - larger.Count - smaller.Count;
        if (rank <= larger.Count)
        {
            values = larger;
        }
        else if (rank <= larger.Count + equal)
        {
            return pivot;
        }
        else
        {
            rank -= larger.Count + equal;
            values = smaller;
        }
    }
}
