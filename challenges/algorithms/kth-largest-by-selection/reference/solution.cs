using System;

public int KthLargest(int[] numbers, int k)
{
    int target = k - 1;
    int low = 0, high = numbers.Length - 1;
    while (low < high)
    {
        int pivot = numbers[Random.Shared.Next(low, high + 1)];
        // Larger values go before left, smaller ones after right.
        int left = low, right = high, i = low;
        while (i <= right)
        {
            if (numbers[i] > pivot)
            {
                (numbers[left], numbers[i]) = (numbers[i], numbers[left]);
                left++;
                i++;
            }
            else if (numbers[i] < pivot)
            {
                (numbers[i], numbers[right]) = (numbers[right], numbers[i]);
                // Check the value swapped in from the right before advancing i.
                right--;
            }
            else
            {
                i++;
            }
        }
        if (target < left) high = left - 1;
        else if (target > right) low = right + 1;
        else return pivot;
    }
    return numbers[low];
}
