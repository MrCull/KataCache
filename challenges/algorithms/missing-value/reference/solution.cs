using System;

public int MissingValue(int[] numbers)
{
    int n = numbers.Length;
    int missing = n;
    for (int i = 0; i < n; i++)
        missing ^= i ^ numbers[i];
    return missing;
}
