using System;
using System.Collections.Generic;

public int PropagationDelay(int nodeCount, int[][] links, int start)
{
    var outgoing = new List<(int To, int Delay)>[nodeCount];
    for (int n = 0; n < nodeCount; n++) outgoing[n] = new List<(int, int)>();
    foreach (var link in links) outgoing[link[0]].Add((link[1], link[2]));

    var arrival = new int[nodeCount];
    Array.Fill(arrival, int.MaxValue);
    arrival[start] = 0;
    var queue = new PriorityQueue<int, int>();
    queue.Enqueue(start, 0);
    while (queue.TryDequeue(out int node, out int time))
    {
        if (time > arrival[node]) continue; // a stale entry; the node was settled sooner
        foreach (var (to, delay) in outgoing[node])
        {
            if (time + delay < arrival[to])
            {
                arrival[to] = time + delay;
                queue.Enqueue(to, arrival[to]);
            }
        }
    }

    int last = 0;
    foreach (int t in arrival)
    {
        if (t == int.MaxValue) return -1;
        last = Math.Max(last, t);
    }
    return last;
}
