using System;
using System.Collections.Generic;

// Only finds a value set at exactly the time asked for.
public class TimestampedStore
{
    private readonly Dictionary<(string, int), string> values = new();

    public TimestampedStore()
    {
    }

    public void Set(string key, string value, int time) => values[(key, time)] = value;

    public string Get(string key, int time) => values.TryGetValue((key, time), out var value) ? value : "";
}
