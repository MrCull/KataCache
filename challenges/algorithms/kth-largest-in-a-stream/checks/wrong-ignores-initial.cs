using System;
using System.Collections.Generic;

// Forgets the numbers passed to the constructor.
public class KthLargestTracker
{
    private readonly int k;
    private readonly PriorityQueue<int, int> heap = new();

    public KthLargestTracker(int k, int[] values)
    {
        this.k = k;
    }

    public int Add(int value)
    {
        heap.Enqueue(value, value);
        if (heap.Count > k) heap.Dequeue();
        return heap.Peek();
    }
}
