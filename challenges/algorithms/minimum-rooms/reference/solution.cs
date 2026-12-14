using System;

public int MinimumRooms(int[][] meetings)
{
    var starts = new int[meetings.Length];
    var ends = new int[meetings.Length];
    for (int i = 0; i < meetings.Length; i++)
    {
        starts[i] = meetings[i][0];
        ends[i] = meetings[i][1];
    }
    Array.Sort(starts);
    Array.Sort(ends);
    int ended = 0, rooms = 0;
    for (int i = 0; i < starts.Length; i++)
    {
        while (ends[ended] <= starts[i]) ended++;
        rooms = Math.Max(rooms, i + 1 - ended);
    }
    return rooms;
}
