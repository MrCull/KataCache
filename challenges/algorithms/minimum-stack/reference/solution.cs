using System;
using System.Collections.Generic;

public class MinimumStack
{
    // Each entry is a value and the minimum of it and everything below it.
    private readonly Stack<(int Value, int Min)> entries = new();

    public MinimumStack()
    {
    }

    public void Push(int value)
    {
        int min = entries.Count == 0 ? value : Math.Min(value, entries.Peek().Min);
        entries.Push((value, min));
    }

    public int Pop() => entries.Pop().Value;

    public int Peek() => entries.Peek().Value;

    public int Minimum() => entries.Peek().Min;
}
