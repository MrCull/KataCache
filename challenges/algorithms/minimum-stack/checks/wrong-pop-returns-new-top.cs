using System;
using System.Collections.Generic;

// Pop returns the value left on top instead of the one it removed.
public class MinimumStack
{
    private readonly Stack<(int Value, int Min)> entries = new();

    public MinimumStack()
    {
    }

    public void Push(int value)
    {
        int min = entries.Count == 0 ? value : Math.Min(value, entries.Peek().Min);
        entries.Push((value, min));
    }

    public int Pop()
    {
        entries.Pop();
        return entries.Count == 0 ? 0 : entries.Peek().Value;
    }

    public int Peek() => entries.Peek().Value;

    public int Minimum() => entries.Peek().Min;
}
