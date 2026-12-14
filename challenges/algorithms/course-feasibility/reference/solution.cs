using System;
using System.Collections.Generic;

public bool CanFinishAll(int courseCount, int[][] prerequisites)
{
    var waiting = new List<int>[courseCount];
    for (int c = 0; c < courseCount; c++) waiting[c] = new List<int>();
    var needs = new int[courseCount];
    foreach (var pair in prerequisites)
    {
        waiting[pair[1]].Add(pair[0]);
        needs[pair[0]]++;
    }
    var ready = new Stack<int>();
    for (int c = 0; c < courseCount; c++)
        if (needs[c] == 0) ready.Push(c);
    int taken = 0;
    while (ready.Count > 0)
    {
        int done = ready.Pop();
        taken++;
        foreach (int next in waiting[done])
        {
            needs[next]--;
            if (needs[next] == 0) ready.Push(next);
        }
    }
    return taken == courseCount;
}
