using System;
using System.Collections.Generic;

public class TimestampedStore
{
    private readonly Dictionary<string, List<(int Time, string Value)>> history = new();

    public TimestampedStore()
    {
    }

    public void Set(string key, string value, int time)
    {
        if (!history.TryGetValue(key, out var entries)) history[key] = entries = new();
        entries.Add((time, value)); // times only increase, so each list stays sorted
    }

    public string Get(string key, int time)
    {
        if (!history.TryGetValue(key, out var entries)) return "";
        // Find the first entry later than time; the one before it is the answer.
        int low = 0, high = entries.Count;
        while (low < high)
        {
            int mid = (low + high) / 2;
            if (entries[mid].Time <= time) low = mid + 1;
            else high = mid;
        }
        return low == 0 ? "" : entries[low - 1].Value;
    }
}
