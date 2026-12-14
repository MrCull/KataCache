using System;

public int MaxSubarraySum(int[] numbers)
{
    int current = numbers[0];
    int best = numbers[0];
    for (int i = 1; i < numbers.Length; i++)
    {
        current = Math.Max(numbers[i], current + numbers[i]);
        best = Math.Max(best, current);
    }
    return best;
}
