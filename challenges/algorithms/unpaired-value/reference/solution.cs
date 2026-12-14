using System;

public int UnpairedValue(int[] numbers)
{
    int result = 0;
    foreach (int n in numbers)
        result ^= n;
    return result;
}
