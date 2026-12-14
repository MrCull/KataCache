using System;

public int RotatedMinimum(int[] numbers)
{
    int low = 0, high = numbers.Length - 1;
    while (low < high)
    {
        int mid = low + (high - low) / 2;
        if (numbers[mid] > numbers[high]) low = mid + 1;
        else high = mid;
    }
    return numbers[low];
}
