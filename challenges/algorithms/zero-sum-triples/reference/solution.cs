using System;
using System.Collections.Generic;

public int[][] ZeroSumTriples(int[] numbers)
{
    Array.Sort(numbers);
    var triples = new List<int[]>();
    for (int i = 0; i < numbers.Length - 2; i++)
    {
        if (numbers[i] > 0) break;
        if (i > 0 && numbers[i] == numbers[i - 1]) continue;
        int low = i + 1, high = numbers.Length - 1;
        while (low < high)
        {
            int sum = numbers[i] + numbers[low] + numbers[high];
            if (sum < 0) low++;
            else if (sum > 0) high--;
            else
            {
                triples.Add(new[] { numbers[i], numbers[low], numbers[high] });
                int matched = numbers[low];
                while (low < high && numbers[low] == matched) low++;
                high--;
            }
        }
    }
    return triples.ToArray();
}
