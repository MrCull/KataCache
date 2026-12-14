using System;
using System.Collections.Generic;

public class KthLargestTracker
{
    private readonly int k;
    // A min-heap of the k largest numbers so far: its top is the kth largest.
    private readonly PriorityQueue<int, int> heap = new();

    public KthLargestTracker(int k, int[] values)
    {
        this.k = k;
        foreach (int value in values) Offer(value);
    }

    public int Add(int value)
    {
        Offer(value);
        return heap.Peek();
    }

    private void Offer(int value)
    {
        heap.Enqueue(value, value);
        if (heap.Count > k) heap.Dequeue();
    }
}
