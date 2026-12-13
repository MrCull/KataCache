using System;
using System.Collections.Generic;

public int[] PairSum(int[] numbers, int target)
{
    var next = new Dictionary<int, int>();
    int[] pair = [];
    for (int i = numbers.Length - 1; i >= 0; i--)
    {
        if (next.TryGetValue(target - numbers[i], out int j))
            pair = [i, j];
        next[numbers[i]] = i;
    }
    return pair;
}
